import { cfg } from "./config.js";
import { state } from "./state.js";

const createSupabase = () => {
  if (state.sb) {
    return state.sb;
  }

  if (!cfg.supabaseUrl || !cfg.supabaseKey) {
    throw new Error(
      "Configuration Supabase manquante."
    );
  }

  if (!window.supabase?.createClient) {
    throw new Error(
      "La bibliothèque Supabase n'est pas chargée."
    );
  }

  state.sb =
    window.supabase.createClient(
      cfg.supabaseUrl,
      cfg.supabaseKey
    );

  return state.sb;
};

const getSupabase = () => {
  return state.sb;
};

export {
  createSupabase,
  getSupabase
};