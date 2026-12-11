import { create } from "zustand";
import { useAuthStore } from "./useAuthStore";

// STUN servers for peer discovery + optional TURN for reliable NAT traversal
// To add TURN: set VITE_TURN_URL, VITE_TURN_USERNAME, VITE_TURN_CREDENTIAL in frontend .env
// Free TURN credentials: https://www.metered.ca/stun-turn (free tier available)
const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" },
    { urls: "stun:stun4.l.google.com:19302" },
    // TURN server for reliable connectivity behind NAT/firewalls
    ...(import.meta.env.VITE_TURN_URL
      ? [
          {
            // Accept one TURN URL or a comma-separated list copied from the
            // TURN provider's ICE server instructions.
            urls: import.meta.env.VITE_TURN_URL.split(",").map((url) => url.trim()).filter(Boolean),
            username: import.meta.env.VITE_TURN_USERNAME || "",
            credential: import.meta.env.VITE_TURN_CREDENTIAL || "",
          },
        ]
      : []),
  ],
};

export const useCallStore = create((set, get) => ({
  // Call state
  callStatus: "idle", // idle | calling | incoming | connected
  callType: null, // "audio" | "video"
  callUser: null, // the user we're in a call with { _id, fullName, profilePic }
  isCaller: false,

  // Media state
  localStream: null,
  remoteStream: null,
  peerConnection: null,
  pendingIceCandidates: [],

  // UI toggles
  isMuted: false,
  isCameraOff: false,
  callDuration: 0,
  callTimer: null,

  // ─── Initiate a call ──────────────────────────────────────────
  initiateCall: async (user, type) => {
    const { authUser, socket } = useAuthStore.getState();
    if (!socket || get().callStatus !== "idle") return;

    try {
      const constraints = {
        audio: true,
        video: type === "video",
      };
      const localStream = await navigator.mediaDevices.getUserMedia(constraints);

      set({
        callStatus: "calling",
        callType: type,
        callUser: user,
        isCaller: true,
        localStream,
        remoteStream: new MediaStream(),
      });

      socket.emit("call:initiate", {
        to: user._id,
        from: authUser._id,
        callerName: authUser.fullName,
        callerPic: authUser.profilePic,
        callType: type,
      });
    } catch (error) {
      console.error("Failed to get media devices:", error);
      get().cleanupCall();
    }
  },

  // ─── Handle incoming call ─────────────────────────────────────
  handleIncomingCall: (data) => {
    if (get().callStatus !== "idle") {
      // Already in a call, send busy
      const { socket } = useAuthStore.getState();
      socket?.emit("call:reject", { to: data.from, from: useAuthStore.getState().authUser._id });
      return;
    }

    set({
      callStatus: "incoming",
      callType: data.callType,
      callUser: {
        _id: data.from,
        fullName: data.callerName,
        profilePic: data.callerPic,
      },
      isCaller: false,
    });
  },

  // ─── Accept incoming call ─────────────────────────────────────
  acceptCall: async () => {
    const { callUser, callType } = get();
    const { authUser, socket } = useAuthStore.getState();
    if (!socket || !callUser) return;

    try {
      const constraints = {
        audio: true,
        video: callType === "video",
      };
      const localStream = await navigator.mediaDevices.getUserMedia(constraints);

      set({
        callStatus: "connected",
        localStream,
        remoteStream: new MediaStream(),
      });

      socket.emit("call:accept", {
        to: callUser._id,
        from: authUser._id,
      });

      // Wait for the caller to send the offer
    } catch (error) {
      console.error("Failed to accept call:", error);
      get().rejectCall();
    }
  },

  // ─── Reject incoming call ─────────────────────────────────────
  rejectCall: () => {
    const { callUser } = get();
    const { socket, authUser } = useAuthStore.getState();
    if (socket && callUser) {
      socket.emit("call:reject", {
        to: callUser._id,
        from: authUser._id,
      });
    }
    get().cleanupCall();
  },

  // ─── Create and send WebRTC offer ─────────────────────────────
  createOffer: async () => {
    const { callUser, localStream, remoteStream } = get();
    const { socket } = useAuthStore.getState();
    if (!socket || !callUser || !localStream) return;

    const pc = new RTCPeerConnection(ICE_SERVERS);
    set({ peerConnection: pc, pendingIceCandidates: [] });

    // Add local tracks to peer connection
    localStream.getTracks().forEach((track) => {
      pc.addTrack(track, localStream);
    });

    // Handle remote audio/video tracks as they arrive.
    pc.ontrack = (event) => {
      const currentTracks = get().remoteStream?.getTracks() || [];
      const incomingTracks = event.streams?.[0]?.getTracks?.() || [event.track];
      const mergedTracks = [...currentTracks];
      for (const track of incomingTracks) {
        if (track && !mergedTracks.some((current) => current.id === track.id)) {
          mergedTracks.push(track);
        }
      }
      set({ remoteStream: new MediaStream(mergedTracks) });
    };

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("call:ice-candidate", {
          to: callUser._id,
          candidate: event.candidate,
        });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "disconnected" || pc.connectionState === "failed") {
        get().endCall();
      }
    };

    // Create and send offer
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    socket.emit("call:offer", {
      to: callUser._id,
      offer: pc.localDescription,
    });

    // Start call timer
    get().startCallTimer();
  },

  // ─── Handle incoming offer ────────────────────────────────────
  handleOffer: async (data) => {
    const { localStream, remoteStream, callUser } = get();
    const { socket } = useAuthStore.getState();
    if (!socket || !localStream) return;

    const pc = new RTCPeerConnection(ICE_SERVERS);
    set({ peerConnection: pc });

    // Add local tracks
    localStream.getTracks().forEach((track) => {
      pc.addTrack(track, localStream);
    });

    // Handle each remote track and publish a fresh MediaStream reference.
    // A fresh reference ensures React updates when audio/video tracks arrive separately.
    pc.ontrack = (event) => {
      const currentTracks = get().remoteStream?.getTracks() || [];
      const incomingTrack = event.track;
      if (!incomingTrack || currentTracks.some((track) => track.id === incomingTrack.id)) return;

      set({
        remoteStream: new MediaStream([...currentTracks, incomingTrack]),
      });
    };

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("call:ice-candidate", {
          to: data.from,
          candidate: event.candidate,
        });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "disconnected" || pc.connectionState === "failed") {
        get().endCall();
      }
    };

    // Set remote description and create answer
    await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
    await get().flushPendingIceCandidates();
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    socket.emit("call:answer", {
      to: data.from,
      answer: pc.localDescription,
    });

    set({ peerConnection: pc, callStatus: "connected" });

    // Start call timer
    get().startCallTimer();
  },

  // ─── Handle incoming answer ───────────────────────────────────
  handleAnswer: async (data) => {
    const { peerConnection } = get();
    if (!peerConnection) return;

    await peerConnection.setRemoteDescription(new RTCSessionDescription(data.answer));
    await get().flushPendingIceCandidates();
    set({ callStatus: "connected" });
  },

  // ─── Handle ICE candidate ────────────────────────────────────
  handleIceCandidate: async (data) => {
    const { peerConnection } = get();
    if (!peerConnection || !peerConnection.remoteDescription) {
      set((state) => ({
        pendingIceCandidates: [...state.pendingIceCandidates, data.candidate],
      }));
      return;
    }

    try {
      await peerConnection.addIceCandidate(new RTCIceCandidate(data.candidate));
    } catch (error) {
      console.error("Error adding ICE candidate:", error);
    }
  },

  flushPendingIceCandidates: async () => {
    const { peerConnection, pendingIceCandidates } = get();
    if (!peerConnection?.remoteDescription || pendingIceCandidates.length === 0) return;

    set({ pendingIceCandidates: [] });
    for (const candidate of pendingIceCandidates) {
      try {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (error) {
        console.error("Error applying queued ICE candidate:", error);
      }
    }
  },

  // ─── End call ─────────────────────────────────────────────────
  endCall: () => {
    const { callUser } = get();
    const { socket } = useAuthStore.getState();

    if (socket && callUser) {
      socket.emit("call:end", { to: callUser._id });
    }

    get().cleanupCall();
  },

  // ─── Toggle mute ──────────────────────────────────────────────
  toggleMute: () => {
    const { localStream, isMuted } = get();
    if (!localStream) return;

    localStream.getAudioTracks().forEach((track) => {
      track.enabled = isMuted; // toggle
    });
    set({ isMuted: !isMuted });
  },

  // ─── Toggle camera ────────────────────────────────────────────
  toggleCamera: () => {
    const { localStream, isCameraOff } = get();
    if (!localStream) return;

    localStream.getVideoTracks().forEach((track) => {
      track.enabled = isCameraOff; // toggle
    });
    set({ isCameraOff: !isCameraOff });
  },

  // ─── Call timer ───────────────────────────────────────────────
  startCallTimer: () => {
    const timer = setInterval(() => {
      set((state) => ({ callDuration: state.callDuration + 1 }));
    }, 1000);
    set({ callTimer: timer });
  },

  // ─── Cleanup ──────────────────────────────────────────────────
  cleanupCall: () => {
    const { localStream, peerConnection, callTimer } = get();

    // Stop all local tracks
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
    }

    // Close peer connection
    if (peerConnection) {
      peerConnection.close();
    }

    // Clear timer
    if (callTimer) {
      clearInterval(callTimer);
    }

    set({
      callStatus: "idle",
      callType: null,
      callUser: null,
      isCaller: false,
      localStream: null,
      remoteStream: null,
      peerConnection: null,
      pendingIceCandidates: [],
      isMuted: false,
      isCameraOff: false,
      callDuration: 0,
      callTimer: null,
    });
  },

  // ─── Subscribe to socket call events ──────────────────────────
  subscribeToCallEvents: () => {
    const { socket } = useAuthStore.getState();
    if (!socket) return;

    socket.on("call:incoming", (data) => {
      get().handleIncomingCall(data);
    });

    socket.on("call:accepted", () => {
      set({ callStatus: "connected" });
      // Now create the offer
      get().createOffer();
    });

    socket.on("call:rejected", () => {
      get().cleanupCall();
    });

    socket.on("call:offer", (data) => {
      get().handleOffer(data);
    });

    socket.on("call:answer", (data) => {
      get().handleAnswer(data);
    });

    socket.on("call:ice-candidate", (data) => {
      get().handleIceCandidate(data);
    });

    socket.on("call:ended", () => {
      get().cleanupCall();
    });

    socket.on("call:unavailable", () => {
      get().cleanupCall();
    });
  },

  unsubscribeFromCallEvents: () => {
    const { socket } = useAuthStore.getState();
    if (!socket) return;

    socket.off("call:incoming");
    socket.off("call:accepted");
    socket.off("call:rejected");
    socket.off("call:offer");
    socket.off("call:answer");
    socket.off("call:ice-candidate");
    socket.off("call:ended");
    socket.off("call:unavailable");
  },
}));
