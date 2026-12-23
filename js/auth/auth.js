import { state } from "../core/state.js";
import { getSupabase } from "../core/supabase.js";

const getClient = () => {
  const sb = getSupabase();

  if (!sb) {
    throw new Error("Client Supabase non initialisé.");
  }

  return sb;
};

const signIn = async (email, password) => {
  const sb = getClient();

  return await sb.auth.signInWithPassword({
    email: String(email || "").trim(),
    password
  });
};

const signOut = async () => {
  const sb = getClient();

  const result = await sb.auth.signOut();

  state.sess = null;
  state.me = null;

  return result;
};

const resetPassword = async email => {
  const sb = getClient();

  return await sb.auth.resetPasswordForEmail(
    String(email || "").trim(),
    {
      redirectTo: `${location.origin}${location.pathname}`
    }
  );
};

const updatePassword = async password => {
  const sb = getClient();

  return await sb.auth.updateUser({
    password
  });
};

const checkInvitation = async invite => {
  const sb = getClient();

  return await sb.rpc("check_invitation", {
    p_invite: String(invite || "")
      .trim()
      .toUpperCase()
  });
};

const applyInvitation = async invite => {
  const sb = getClient();

  return await sb.rpc("apply_membership", {
    p_invite: String(invite || "")
      .trim()
      .toUpperCase()
  });
};

const signUp = async ({
  email,
  password,
  invite,
  name,
  username,
  university,
  study_level,
  redirectTo
}) => {
  const sb = getClient();

  return await sb.auth.signUp({
    email: String(email || "").trim().toLowerCase(),
    password,
    options: {
      emailRedirectTo: redirectTo,
      data: {
        name: String(name || "").trim(),
        username: String(username || "").trim(),
        university: String(university || "").trim(),
        study_level: String(study_level || "").trim(),
        invite: String(invite || "").trim().toUpperCase()
      }
    }
  });
};

const getCurrentSession = async () => {
  const sb = getClient();

  return await sb.auth.getSession();
};

export {
  signIn,
  signOut,
  resetPassword,
  updatePassword,
  checkInvitation,
  applyInvitation,
  signUp,
  getCurrentSession
};