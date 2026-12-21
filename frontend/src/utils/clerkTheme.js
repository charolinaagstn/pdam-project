export const clerkAppearance = {
  variables: {
    colorPrimary: "#0f5499",
    colorText: "#1b2028",
    colorTextSecondary: "#525c6a",
    colorBackground: "#ffffff",
    colorInputBackground: "#ffffff",
    colorInputText: "#1b2028",
    borderRadius: "4px",
    fontFamily: "'Public Sans', 'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif",
  },
  elements: {
    rootBox: "!w-full !max-w-full flex justify-center",
    cardBox: "!w-full !max-w-full !shadow-none !border-0 !bg-transparent",
    card: "!w-full !max-w-full !shadow-none !border-0 !bg-transparent !p-0 !gap-4",
    headerTitle: "text-[#1b2028] text-[20px] font-bold tracking-tight",
    headerSubtitle: "text-[#525c6a] text-[13px]",
    socialButtonsBlockButton:
      "border border-[#8a94a6] border-b-[#5e6a7e] bg-white hover:bg-[#f7f8fa] text-[#1b2028] rounded-[4px] transition-colors text-[13px] font-semibold",
    formFieldLabel: "text-[12px] font-semibold text-[#374151]",
    formFieldInput:
      "rounded-[4px] border border-[#8a94a6] border-b-[#525c6a] bg-white focus:border-[#0f5499] focus:shadow-[inset_0_-2px_0_0_#0f5499,0_0_0_2px_rgba(15,84,153,0.2)] text-[13.5px] text-[#1b2028] transition-colors",
    formButtonPrimary:
      "bg-[#0f5499] hover:bg-[#0b3f75] active:bg-[#082f58] text-white font-semibold rounded-[4px] transition-colors text-[13.5px] min-h-[40px]",
    footer: "!bg-transparent !bg-none !border-t !border-[#dde1e7] !mt-4 !pt-3 !shadow-none",
    footerAction: "!bg-transparent !bg-none !border-0 !py-2",
    footerActionText: "!text-[#525c6a]",
    footerActionLink: "text-[#0f5499] hover:text-[#0b3f75] font-semibold",
    footerPages: "!bg-transparent",
    identityPreviewEditButton: "text-[#0f5499] hover:text-[#0b3f75]",
  },
};
