import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_API_SETTINGS, type ApiSettings } from "@/services/mockData";

interface ApiSettingsStore extends ApiSettings {
  setApiKey: (key: string) => void;
  setBaseUrl: (url: string) => void;
  setModel: (model: string) => void;
  updateSettings: (patch: Partial<ApiSettings>) => void;
  resetSettings: () => void;
}

export const useApiSettingsStore = create<ApiSettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_API_SETTINGS,

      setApiKey: (apiKey) => set({ apiKey }),
      setBaseUrl: (baseUrl) => set({ baseUrl }),
      setModel: (model) => set({ model }),
      updateSettings: (patch) => set(patch),
      resetSettings: () => set(DEFAULT_API_SETTINGS),
    }),
    {
      name: "soulchat-api-settings",
      version: 1,
    }
  )
);
