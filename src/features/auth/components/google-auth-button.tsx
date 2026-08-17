"use client";

import { Button } from "@/components/ui/button";
import { t, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface GoogleAuthButtonProps {
  intent: "signin" | "signup";
  locale: Locale;
  nextPath?: string;
  className?: string;
}

function GoogleIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
    >
      <path
        fill="#4285F4"
        d="M21.6 12.23c0-.71-.06-1.4-.18-2.07H12v3.91h5.38a4.6 4.6 0 0 1-2 3.02v2.54h3.24c1.9-1.75 2.98-4.33 2.98-7.4Z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.7 0 4.98-.9 6.64-2.43l-3.24-2.54c-.9.6-2.05.96-3.4.96-2.61 0-4.82-1.76-5.61-4.13H3.04v2.62A10 10 0 0 0 12 22Z"
      />
      <path
        fill="#FBBC05"
        d="M6.39 13.86A6.02 6.02 0 0 1 6.07 12c0-.65.11-1.27.32-1.86V7.52H3.04A10 10 0 0 0 2 12c0 1.61.38 3.14 1.04 4.48l3.35-2.62Z"
      />
      <path
        fill="#EA4335"
        d="M12 6.01c1.47 0 2.78.5 3.82 1.49l2.87-2.87A9.63 9.63 0 0 0 12 2a10 10 0 0 0-8.96 5.52l3.35 2.62C7.18 7.77 9.39 6.01 12 6.01Z"
      />
    </svg>
  );
}

export function GoogleAuthButton({
  intent,
  locale,
  nextPath = "/dashboard",
  className,
}: GoogleAuthButtonProps) {
  const searchParams = new URLSearchParams({
    intent,
    locale,
    next: nextPath,
  });

  return (
    <Button
      asChild
      variant="outline"
      className={cn("h-11 w-full gap-2", className)}
    >
      <a href={`/api/auth/google?${searchParams.toString()}`}>
        <GoogleIcon />
        {t(
          intent === "signup"
            ? "auth.oauth.signupWithGoogle"
            : "auth.oauth.signinWithGoogle",
          locale
        )}
      </a>
    </Button>
  );
}

export function AuthFormDivider({ locale }: { locale: Locale }) {
  return (
    <div className="relative" role="separator">
      <div className="absolute inset-0 flex items-center" aria-hidden="true">
        <span className="w-full border-t" />
      </div>
      <div className="relative flex justify-center text-xs uppercase">
        <span className="bg-background px-2 text-muted-foreground">
          {t("auth.oauth.orEmail", locale)}
        </span>
      </div>
    </div>
  );
}
