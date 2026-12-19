import { SignUp } from "@clerk/react";
import AuthLayout from "../components/AuthLayout";
import { clerkAppearance } from "../utils/clerkTheme";

export default function SignUpPage() {
  return (
    <AuthLayout mode="sign-up">
      <SignUp
        path="/sign-up"
        routing="path"
        signInUrl="/sign-in"
        fallbackRedirectUrl="/"
        appearance={clerkAppearance}
      />
    </AuthLayout>
  );
}
