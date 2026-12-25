import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, FormError, Input, LoadingScreen, useComingSoon } from "@/shared/ui";
import { getFieldMessage, getStatus } from "@/shared/api/errors";
import { ROUTES, withQuery } from "@/shared/config/routes";
import { GoogleLogin } from "@react-oauth/google";
import { useRegister, useGoogleSignIn } from "../api/useAuth";
import { AuthDivider, PasswordHint } from "../components";

export const SignUp: React.FC = () => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  const comingSoon = useComingSoon();
  const registerMutation = useRegister();
  const googleMutation = useGoogleSignIn();
  const [showLoader, setShowLoader] = useState(false);

  const handleGoogle = (credential?: string) => {
    if (!credential) return;
    setShowLoader(true);
    googleMutation.mutate(credential, {
      onError: (error) => {
        setShowLoader(false);
        console.error("Google sign-up failed:", error);
      },
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !fullName) return;

    registerMutation.mutate(
      { email, password, full_name: fullName },
      {
        onSuccess: () => {
          // The account exists but can't sign in until the emailed link is
          // used, so point them at their inbox rather than the login form.
          navigate(withQuery(ROUTES.checkEmail, { email }));
        },
        onError: (error) => {
          console.error("Registration failed:", error);
        },
      },
    );
  };

  const status = getStatus(registerMutation.error);
  const registerError =
    status === 409
      ? "That email is already registered. Try logging in instead."
      : getFieldMessage(registerMutation.error, "password") ??
      getFieldMessage(registerMutation.error, "email") ??
      (status === 422
        ? "Please check your details and try again."
        : "Failed to register. Please try again.");

  return (
    <>
      {showLoader && (
        <LoadingScreen
          ready={googleMutation.isSuccess}
          onDone={() => navigate(ROUTES.dashboard, { replace: true })}
        />
      )}
      <div className="text-center mb-6 short:mb-4">
        <h2 className="text-3xl short:text-2xl font-bold text-white mb-1.5 tracking-tight">
          Create your account
        </h2>
        <p className="text-white/55">
          Start exploring Africa's story with cited, level-aware answers.
        </p>
      </div>

      <form className="space-y-4 short:space-y-3" onSubmit={handleSubmit}>
        <Input
          label="Full Name"
          placeholder="Amara Okafor"
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />

        <Input
          label="Email Address"
          type="email"
          placeholder="name@example.com"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <div className="space-y-1.5">
          <Input
            label="Password"
            isPassword
            placeholder="••••••••"
            autoComplete="new-password"
            maxLength={128}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <PasswordHint className="text-white/40" />
        </div>

        {registerMutation.isError && (
          <FormError>{registerError}</FormError>
        )}

        <Button
          variant="gold"
          className="w-full text-base h-12 short:h-11"
          htmlType="submit"
          loading={registerMutation.isPending}
        >
          Create Account
        </Button>
      </form>

      <div className="mt-6 short:mt-4">
        <AuthDivider label="Or continue with" />

        <div className="mt-4 flex justify-center">
          <GoogleLogin
            onSuccess={({ credential }) => handleGoogle(credential)}
            onError={() => console.error("Google sign-up was cancelled or failed")}
            theme="filled_black"
            shape="pill"
            text="signup_with"
            width="320"
          />
        </div>
        {googleMutation.isError && !showLoader && (
          <FormError>Google sign-up failed. Please try again.</FormError>
        )}
      </div>

      <p className="mt-6 short:mt-4 text-center text-sm text-white/55">
        Already have an account?{" "}
        <Link to={ROUTES.login} className="text-gold hover:text-gold-light font-medium transition-colors">
          Log in
        </Link>
      </p>

      <p className="mt-3 text-center text-xs text-white/40">
        By signing up, you agree to our{" "}
        <button
          type="button"
          onClick={() => comingSoon("Terms of Service")}
          className="text-gold/80 hover:text-gold transition-colors"
        >
          Terms of Service
        </button>{" "}
        and{" "}
        <button
          type="button"
          onClick={() => comingSoon("Privacy Policy")}
          className="text-gold/80 hover:text-gold transition-colors"
        >
          Privacy Policy
        </button>
        .
      </p>
    </>
  );
};
