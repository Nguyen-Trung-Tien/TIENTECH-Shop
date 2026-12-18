import { useTranslation } from "react-i18next";
import { Eye as FiEye, EyeOff as FiEyeOff, CheckCircle2 as FiCheckCircle } from "lucide-react";
import React, { useState } from "react";
import { showErrorToast, showSuccessToast, showWarningToast } from "../../utils/toastHelper";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import { updatePasswordApi } from "../../api/userApi";

const ChangePasswordModal = ({ show, onHide, userId: _userId }) => {
  const { t } = useTranslation("auth");
  const [loading, setLoading] = useState(false);
  const [passwordData, setPasswordData] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState({
    oldPassword: false,
    newPassword: false,
    confirmPassword: false,
  });

  const toggleShowPassword = (field) => {
    setShowPassword((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  const handleSave = async () => {
    const { oldPassword, newPassword, confirmPassword } = passwordData;

    if (!oldPassword || !newPassword || !confirmPassword) {
      return showWarningToast(t("profilePage.changePwdMissing"));
    }

    if (newPassword.length < 6) {
      return showWarningToast(t("profilePage.changePwdMinLen"));
    }

    if (newPassword !== confirmPassword) {
      return showErrorToast(t("profilePage.changePwdMismatch"));
    }

    try {
      setLoading(true);
      // Backend expects oldPassword and newPassword in req.body
      // authenticateToken middleware provides userId
      const res = await updatePasswordApi({ oldPassword, newPassword });
      if (res.errCode === 0) {
        showSuccessToast(t("profilePage.changePwdSuccess"));
        setPasswordData({
          oldPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
        onHide();
      } else showErrorToast(res.errMessage, t("profilePage.changePwdFail"));
    } catch (err) {
      showErrorToast(err, t("profilePage.changePwdFail"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={show}
      onClose={onHide}
      size="md"
      title={t("profilePage.changePwdTitle")}
      subtitle={t("profilePage.changePwdSubtitle")}
      loading={loading}
      loadingMessage={t("profilePage.changePwdLoading")}
    >
      <div className="space-y-4">
        {[
          {
            name: "oldPassword",
            label: t("profilePage.oldPwdLabel"),
            placeholder: t("profilePage.oldPwdPlaceholder"),
          },
          {
            name: "newPassword",
            label: t("profilePage.newPwdLabel"),
            placeholder: t("profilePage.newPwdPlaceholder"),
          },
          {
            name: "confirmPassword",
            label: t("profilePage.confirmPwdLabel"),
            placeholder: t("profilePage.confirmPwdPlaceholder"),
          },
        ].map(({ name, label, placeholder }) => (
          <div key={name} className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 dark:text-slate-400 uppercase tracking-widest ml-1">
              {label}
            </label>
            <div className="relative group">
              <input
                type={showPassword[name] ? "text" : "password"}
                name={name}
                value={passwordData[name]}
                onChange={(e) =>
                  setPasswordData((prev) => ({
                    ...prev,
                    [name]: e.target.value,
                  }))
                }
                placeholder={placeholder}
                className="w-full h-12 px-4 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-2xl text-sm font-bold dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={() => toggleShowPassword(name)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-400 hover:text-blue-600 transition-colors cursor-pointer"
              >
                {showPassword[name] ? (
                  <FiEyeOff size={18} />
                ) : (
                  <FiEye size={18} />
                )}
              </button>
            </div>
          </div>
        ))}

        <div className="flex gap-3 sm:gap-4 pt-4">
          <Button
            variant="secondary"
            className="flex-1 h-13 rounded-2xl text-xs font-black uppercase tracking-widest"
            onClick={onHide}
          >
            {t("profilePage.cancelBtn")}
          </Button>
          <Button
            variant="primary"
            className="flex-1 h-13 rounded-2xl text-xs font-black uppercase tracking-widest bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/20"
            loading={loading}
            icon={FiCheckCircle}
            onClick={handleSave}
          >
            {t("profilePage.updateBtn")}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default ChangePasswordModal;
