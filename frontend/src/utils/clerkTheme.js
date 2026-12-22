export const clerkAppearance = {
  variables: {
    colorPrimary: "#4f46e5",
    colorText: "#111827",
    colorTextSecondary: "#64748b",
    colorBackground: "#ffffff",
    colorInputBackground: "#ffffff",
    colorInputText: "#111827",
    borderRadius: "10px",
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
  },
  elements: {
    rootBox: "!w-full !max-w-full flex justify-center",
    cardBox: "!w-full !max-w-full !shadow-none !border-0 !bg-transparent",
    card: "!w-full !max-w-full !shadow-none !border-0 !bg-transparent !p-0 !gap-4",
    headerTitle: "text-[#111827] text-[22px] font-semibold tracking-tight",
    headerSubtitle: "text-[#64748b] text-[13.5px]",
    socialButtonsBlockButton:
      "border border-[#d3d8e6] bg-white hover:bg-[#f9fafc] text-[#111827] rounded-[10px] transition-colors text-[13.5px] font-medium shadow-xs",
    formFieldLabel: "text-[12.5px] font-medium text-[#334155]",
    formFieldInput:
      "rounded-[10px] border border-[#d3d8e6] bg-white focus:border-[#4f46e5] focus:ring-3 focus:ring-[#4f46e5]/20 text-[13.5px] text-[#111827] transition-all",
    formButtonPrimary:
      "bg-[#4f46e5] hover:bg-[#4338ca] active:bg-[#3730a3] text-white font-medium rounded-[10px] transition-all text-[13.5px] min-h-[42px] shadow-[0_4px_14px_-4px_rgba(79,70,229,0.45)]",
    footer: "!bg-transparent !bg-none !border-t !border-[#eef0f6] !mt-4 !pt-3 !shadow-none",
    footerAction: "!bg-transparent !bg-none !border-0 !py-2",
    footerActionText: "!text-[#64748b]",
    footerActionLink: "text-[#4f46e5] hover:text-[#3730a3] font-medium",
    footerPages: "!bg-transparent",
    identityPreviewEditButton: "text-[#4f46e5] hover:text-[#3730a3]",
  },
};
