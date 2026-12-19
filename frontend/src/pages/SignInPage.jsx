import { SignIn } from "@clerk/react";
import AuthLayout from "../components/AuthLayout";
import { clerkAppearance } from "../utils/clerkTheme";

export default function SignInPage() {
  return (
    <AuthLayout mode="sign-in">
      <SignIn
        path="/sign-in"
        routing="path"
        signUpUrl="/sign-up"
        fallbackRedirectUrl="/"
        appearance={clerkAppearance}
      />
    </AuthLayout>
  );
}
