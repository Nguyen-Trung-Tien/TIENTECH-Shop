import { useTranslation } from "react-i18next";
import React from "react";
import { Camera } from "lucide-react";
import { Button, Modal } from "../../../components/ui";

const ProfileAvatarModal = ({
  isOpen,
  onClose,
  preview,
  avatarLoading,
  onFileChange,
  onUpload,
}) => {
  const { t } = useTranslation("auth");
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("profilePage.avatarModalTitle")}
      size="md"
      loading={avatarLoading}
      loadingMessage={t("profilePage.avatarLoading")}
    >
      <div className="space-y-5 text-center">
        <div className="size-40 sm:size-44 mx-auto rounded-2xl border-2 border-slate-200 dark:border-slate-700 overflow-hidden shadow-md bg-slate-100 dark:bg-slate-800">
          <img
            src={preview || "/images/no-image.png"}
            alt="Preview"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="relative group">
          <input
            type="file"
            accept="image/*"
            onChange={onFileChange}
            aria-label={t("profilePage.avatarSelectAria")}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          />
          <div className="w-full h-14 bg-slate-50 dark:bg-slate-900 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-center gap-2 group-hover:border-blue-500 group-hover:bg-blue-50/50 dark:group-hover:bg-blue-500/10 transition-colors">
            <Camera className="text-slate-400 group-hover:text-blue-600 transition-colors size-4.5" />
            <span className="text-sm font-medium text-slate-600 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              {t("profilePage.avatarPickFromDevice")}
            </span>
          </div>
        </div>

        <div className="flex gap-2.5 pt-1">
          <Button
            variant="secondary"
            className="flex-1 h-10 rounded-xl font-semibold"
            onClick={onClose}
          >
            {t("profilePage.cancelBtn")}
          </Button>
          <Button
            variant="primary"
            className="flex-1 h-10 rounded-xl font-semibold bg-blue-600 hover:bg-blue-700"
            loading={avatarLoading}
            onClick={onUpload}
          >
            {t("profilePage.avatarSubmitNow")}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default ProfileAvatarModal;
