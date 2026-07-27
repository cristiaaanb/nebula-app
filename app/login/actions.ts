"use server";

import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { redirect } from "next/navigation";

export type AuthActionResult =
  | { error: string }
  | { success: true; message?: string };

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll(); },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch (error) {}
        },
      },
    }
  );
}

export async function loginAction(formData: FormData): Promise<AuthActionResult> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Credenziali non valide. Riprova." };

  return { success: true };
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
  
export async function signupAction(formData: FormData): Promise<AuthActionResult> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) return { error: error.message };

  // 🚀 LA BLINDATURA ANTI-WTF:
  // Se l'array identities è vuoto, significa che l'email era già nel database!
  if (data.user && data.user.identities && data.user.identities.length === 0) {
    return { error: "Questa email è già registrata. Torna al Login o recupera la password." };
  }

  return { success: true };
} 

// 🚀 NUOVA AZIONE: Reset della password
export async function resetPasswordAction(formData: FormData) {
  const email = formData.get("email") as string;
  const supabase = await createClient();

  // 🛡️ Il fallback su localhost serve solo in sviluppo: se manca in produzione,
  // le email di reset password punterebbero a localhost per l'utente finale.
  // Logghiamo forte invece di lasciarlo passare in silenzio.
  if (!process.env.NEXT_PUBLIC_SITE_URL && process.env.NODE_ENV === "production") {
    console.error("⚠️ NEXT_PUBLIC_SITE_URL non configurato in produzione: le email di reset password punteranno a localhost.");
  }
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  // 🚀 FIX: Ora puntiamo al Callback, e gli diciamo di mandarci a /aggiorna-password DOPO aver salvato i cookie
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl}/auth/callback?next=/aggiorna-password`, 
  });

  if (error) return { error: error.message };

  return { success: true, message: "Email di recupero inviata! Controlla la tua casella di posta." };
}

// 🚀 NUOVA AZIONE: Aggiorna la password dopo il reset
export async function updatePasswordAction(formData: FormData): Promise<AuthActionResult> {
  const password = formData.get("password") as string;
  const confirmPassword = formData.get("confirmPassword") as string;
  const supabase = await createClient();

  if (password !== confirmPassword) {
    return { error: "I codici di sicurezza non coincidono." };
  }

  // updateUser aggiorna i dati dell'utente attualmente loggato (o validato tramite link di reset)
  const { error } = await supabase.auth.updateUser({
    password: password
  });

  if (error) return { error: error.message };

  return { success: true };
}