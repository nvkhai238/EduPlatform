import { useLanguage } from "@/lib/i18n";
import { useTheme } from "next-themes";
import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { t } = useLanguage();
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      containerAriaLabel={t("Thông báo", "Notifications")}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast: "toast",
          actionButton:
            "group-[.toast]:bg-primary-700 group-[.toast]:text-card",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
