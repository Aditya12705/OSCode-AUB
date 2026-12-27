"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { ApiError } from "@/lib/api/client";
import { getCurrentProfile } from "@/lib/api/profiles";
import { getCurrentApplicationUser, getOrProvisionCurrentUser } from "@/lib/api/users";
import type { ApplicationUser, UserProfile } from "@/lib/api/types";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { safeInternalPath } from "@/lib/safe-redirect";

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  applicationUser: ApplicationUser | null;
  profile: UserProfile | null;
  status: "loading" | "signed-out" | "authenticated" | "unconfigured";
  accountLoading: boolean;
  profileReady: boolean;
  profileLoading: boolean;
  authError: string | null;
  profileError: string | null;
  signInWithGoogle: (nextPath?: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshApplicationUser: () => Promise<ApplicationUser>;
  refreshProfile: () => Promise<UserProfile | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [configured] = useState(() => getSupabasePublicConfig() !== null);
  const [session, setSession] = useState<Session | null>(null);
  const [initialized, setInitialized] = useState(() => getSupabasePublicConfig() === null);
  const [applicationUser, setApplicationUser] = useState<ApplicationUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoadedForUserId, setProfileLoadedForUserId] = useState<string | null>(null);
  const [refreshingProfile, setRefreshingProfile] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const sessionUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!configured) return;

    const supabase = createSupabaseBrowserClient();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      const nextUserId = nextSession?.user.id ?? null;
      if (event === "SIGNED_IN" && nextUserId !== sessionUserIdRef.current) {
        setApplicationUser(null);
        setProfile(null);
        setProfileLoadedForUserId(null);
        setAuthError(null);
        setProfileError(null);
      }
      if (!nextSession) {
        setApplicationUser(null);
        setProfile(null);
        setProfileLoadedForUserId(null);
        setAuthError(null);
        setProfileError(null);
      }
      sessionUserIdRef.current = nextUserId;
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) setAuthError("Could not restore your sign-in session.");
      sessionUserIdRef.current = data.session?.user.id ?? null;
      setSession(data.session);
      setInitialized(true);
    }).catch(() => {
      setAuthError("Could not restore your sign-in session.");
      setInitialized(true);
    });

    return () => subscription.unsubscribe();
  }, [configured]);

  useEffect(() => {
    if (!initialized) return;
    if (!session?.user.id) return;

    let active = true;

    void (async () => {
      try {
        const appUser = await getOrProvisionCurrentUser();
        if (!active) return;
        setApplicationUser(appUser);
        if (appUser.accountStatus === "DISABLED") {
          setAuthError("This OSCode account is disabled. Contact the chapter team for help.");
          return;
        }
        try {
          setProfile(await getCurrentProfile());
        } catch (error) {
          if (error instanceof ApiError && error.status === 404) setProfile(null);
          else setProfileError(error instanceof Error ? error.message : "Could not load your profile.");
        }
      } catch (error) {
        if (active) setAuthError(error instanceof Error ? error.message : "Could not load your OSCode account.");
      } finally {
        if (active) setProfileLoadedForUserId(session.user.id);
      }
    })();

    return () => { active = false; };
  }, [initialized, session?.user.id]);

  const signInWithGoogle = useCallback(async (nextPath = "/") => {
    const supabase = createSupabaseBrowserClient();
    const safeNext = safeInternalPath(nextPath, "/");
    const callback = new URL("/auth/callback", window.location.origin);
    callback.searchParams.set("next", safeNext);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback.toString() },
    });
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await createSupabaseBrowserClient().auth.signOut();
    if (error) throw error;
    setSession(null);
    setApplicationUser(null);
    setProfile(null);
  }, []);

  const refreshApplicationUser = useCallback(async () => {
    try {
      const next = await getCurrentApplicationUser();
      setApplicationUser(next);
      setAuthError(null);
      return next;
    } catch (error) {
      setApplicationUser(null);
      setAuthError(error instanceof Error ? error.message : "Could not verify your OSCode account.");
      throw error;
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    setRefreshingProfile(true);
    setProfileError(null);
    try {
      const next = await getCurrentProfile();
      setProfile(next);
      return next;
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        setProfile(null);
        return null;
      }
      const message = error instanceof Error ? error.message : "Could not load your profile.";
      setProfileError(message);
      throw error;
    } finally {
      setRefreshingProfile(false);
    }
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    session,
    user: session?.user ?? null,
    applicationUser,
    profile,
    status: !configured ? "unconfigured" : !initialized ? "loading" : session ? "authenticated" : "signed-out",
    accountLoading: Boolean(session && !applicationUser && !authError),
    profileReady: Boolean(session?.user.id && profileLoadedForUserId === session.user.id),
    profileLoading: refreshingProfile || Boolean(session?.user.id && applicationUser?.accountStatus === "ACTIVE" && profileLoadedForUserId !== session.user.id),
    authError,
    profileError,
    signInWithGoogle,
    signOut,
    refreshApplicationUser,
    refreshProfile,
  }), [session, applicationUser, profile, configured, initialized, profileLoadedForUserId, refreshingProfile, authError, profileError, signInWithGoogle, signOut, refreshApplicationUser, refreshProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider.");
  return value;
}
