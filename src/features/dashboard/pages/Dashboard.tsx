import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "@/features/auth";
import type { ChatHandoff } from "@/features/chat";
import { ROUTES } from "@/shared/config/routes";
import { getFirstName } from "@/shared/lib/format";
import { useComingSoon } from "@/shared/ui";
import {
  ActionPills,
  DashboardBackground,
  DashboardTopBar,
  PromptBox,
} from "../components";
import { PILLS, PILL_ROUTES } from "../data";

export const Dashboard: React.FC = () => {
  const { data: user } = useUser();
  const firstName = getFirstName(user?.full_name) ?? "there";
  const navigate = useNavigate();
  const comingSoon = useComingSoon();
  const [prompt, setPrompt] = useState("");

  // The chat screen asks the question, so the answer is mixed and poured there.
  const submitPrompt = () => {
    const trimmed = prompt.trim();
    if (!trimmed) return;
    const state: ChatHandoff = { prompt: trimmed };
    navigate(ROUTES.chat, { state });
  };

  return (
    <>
      <DashboardBackground />

      <div className="relative z-10 flex flex-col h-full overflow-y-auto custom-scrollbar">
        <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-4 sm:py-6 flex flex-col min-h-full">
          <DashboardTopBar />

          <div className="flex-1 flex flex-col items-center justify-center sm:-mt-10">
            <h1
              className="font-display font-bold text-2xl sm:text-3xl text-white text-center mb-6 sm:mb-8 drop-shadow-lg"
              style={{ textShadow: "0 2px 16px rgba(0,0,0,0.6)" }}
            >
              Welcome {firstName}, how may I help you today?
            </h1>

            <PromptBox
              value={prompt}
              onChange={setPrompt}
              onSubmit={submitPrompt}
            />

            <ActionPills
              labels={PILLS}
              onSelect={(label) => {
                const route = PILL_ROUTES[label];
                if (route) navigate(route);
                else comingSoon(label);
              }}
            />
          </div>

          {/* bottom breathing room */}
          <div className="h-8" />
        </div>
      </div>
    </>
  );
};
