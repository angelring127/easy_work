import { z } from "zod";
import { defaultLocale, isValidLocale, t, type Locale } from "@/lib/i18n";

// 회원가입 폼 스키마
export function createSignUpSchema(locale: Locale = defaultLocale) {
  const safeLocale = isValidLocale(locale) ? locale : defaultLocale;

  return z
    .object({
      email: z
        .string()
        .min(1, t("auth.signup.validation.emailRequired", safeLocale))
        .email(t("auth.signup.validation.invalidEmail", safeLocale)),
      password: z
        .string()
        .min(8, t("auth.signup.validation.passwordMinLength", safeLocale))
        .regex(/[A-Za-z]/, t("auth.signup.validation.passwordLetter", safeLocale))
        .regex(/[0-9]/, t("auth.signup.validation.passwordDigit", safeLocale)),
      confirmPassword: z
        .string()
        .min(1, t("auth.signup.validation.confirmPasswordRequired", safeLocale)),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t("auth.signup.validation.passwordMismatch", safeLocale),
      path: ["confirmPassword"],
    });
}

const signInSchemaBase = z.object({
  email: z.string().min(1),
  password: z.string().min(1),
});

// 로그인 폼 스키마
export function createSignInSchema(locale: Locale = defaultLocale) {
  const safeLocale: Locale = isValidLocale(locale) ? locale : defaultLocale;

  return z.object({
    email: z
      .string()
      .min(1, t("auth.login.validation.emailRequired", safeLocale))
      .email(t("auth.login.validation.invalidEmail", safeLocale)),
    password: z
      .string()
      .min(1, t("auth.login.validation.passwordRequired", safeLocale)),
  });
}

// 타입 정의
export type SignUpFormData = z.infer<ReturnType<typeof createSignUpSchema>>;
export type SignInFormData = z.infer<typeof signInSchemaBase>;

// API 응답 타입
export interface AuthApiResponse {
  success: boolean;
  message?: string;
  error?: string;
  data?: {
    user?: {
      id: string;
      email: string;
      role?: string;
      platformAdminRole?: string | null;
    };
    needsEmailConfirmation?: boolean;
  };
  details?: any;
}
