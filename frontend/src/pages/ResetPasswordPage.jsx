import { useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { axiosInstance } from "../lib/axios.js";
import { Lock, Loader2, MessageSquare, ArrowRight, CheckCircle, Mail } from "lucide-react";
import toast from "react-hot-toast";

const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [email, setEmail] = useState("");
  const [emailSent, setEmailSent] = useState(false);

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!email.trim()) return toast.error("Email is required");
    setIsSubmitting(true);
    try {
      await axiosInstance.post("/auth/forgot-password", { email });
      setEmailSent(true);
      toast.success("If an account exists, a reset link has been sent");
    } catch (error) {
      toast.error(error.response?.data?.message || "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (password.length < 6) return toast.error("Password must be at least 6 characters");
    if (password !== confirmPassword) return toast.error("Passwords don't match");
    setIsSubmitting(true);
    try {
      await axiosInstance.post("/auth/reset-password", { token, password });
      setIsSuccess(true);
      toast.success("Password reset successfully!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Invalid or expired token");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="h-screen flex items-center justify-center p-4">
        <div className="text-center max-w-md space-y-6 fade-in-up">
          <div className="w-16 h-16 rounded-2xl bg-success/10 flex items-center justify-center mx-auto">
            <CheckCircle className="w-8 h-8 text-success" />
          </div>
          <h1 className="text-2xl font-bold">Password Reset!</h1>
          <p className="text-base-content/50">Your password has been successfully reset.</p>
          <Link to="/login" className="btn btn-primary">
            Sign In <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </div>
      </div>
    );
  }

  if (token) {
    return (
      <div className="h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-8 fade-in-up">
          <div className="text-center">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Lock className="w-7 h-7 text-primary" />
            </div>
            <h1 className="text-2xl font-bold">Set New Password</h1>
            <p className="text-base-content/50 text-sm mt-1">Enter your new password below</p>
          </div>
          <form onSubmit={handleResetPassword} className="space-y-4">
            <input
              type="password"
              placeholder="New password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input input-bordered w-full h-12 bg-base-200/50 border-base-content/10"
            />
            <input
              type="password"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="input input-bordered w-full h-12 bg-base-200/50 border-base-content/10"
            />
            <button type="submit" className="btn btn-primary w-full h-12" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Reset Password"}
            </button>
          </form>
          <div className="text-center">
            <Link to="/login" className="text-primary text-sm font-semibold hover:underline">
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8 fade-in-up">
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Mail className="w-7 h-7 text-primary" />
          </div>
          <h1 className="text-2xl font-bold">Forgot Password?</h1>
          <p className="text-base-content/50 text-sm mt-1">
            {emailSent
              ? "Check your email for a reset link"
              : "Enter your email to receive a password reset link"}
          </p>
        </div>
        {!emailSent ? (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input input-bordered w-full h-12 bg-base-200/50 border-base-content/10"
            />
            <button type="submit" className="btn btn-primary w-full h-12" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Send Reset Link"}
            </button>
          </form>
        ) : (
          <p className="text-sm text-base-content/50 text-center">
            Didn&apos;t receive the email? Check your spam folder.
          </p>
        )}
        <div className="text-center">
          <Link to="/login" className="text-primary text-sm font-semibold hover:underline">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
