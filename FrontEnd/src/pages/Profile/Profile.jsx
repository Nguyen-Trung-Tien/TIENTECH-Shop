import { useTranslation } from "react-i18next";
import { useState, useEffect, useCallback } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useSearchParams, useNavigate } from "react-router-dom";
import { updateUser } from "../../redux/userSlice";
import { updateUserApi } from "../../api/userApi";
import { showErrorToast, showSuccessToast } from "../../utils/toastHelper";
import ChangePasswordModal from "./ChangePasswordModal";
import { m as Motion, AnimatePresence } from "framer-motion";
import { Loader } from "../../components/ui";
import AccountLayout from "../../components/LayoutComponent/AccountLayout";
import AddressManager from "./AddressManager";
import ProfileHeroCard from "./components/ProfileHeroCard";
import ProfileInfoTab from "./components/ProfileInfoTab";
import ChangePasswordTab from "./components/ChangePasswordTab";
import ProfileSecurityTab from "./components/ProfileSecurityTab";
import ProfileAvatarModal from "./components/ProfileAvatarModal";
import { useDocumentMeta } from "../../features/shared/hooks/useDocumentMeta";
import { useUpdateProfileMutation } from "../../features/account/queries";

const Profile = () => {
  const { t } = useTranslation("auth");
  useDocumentMeta({
    title: t("profilePage.metaTitle"),
    description: t("profilePage.metaDesc"),
    canonicalPath: "/profile",
  });

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.user.user);
  const [searchParams, setSearchParams] = useSearchParams();
  const tabFromUrl = searchParams.get("tab");

  // Redirect legacy tickets tab to unified /support-tickets page
  useEffect(() => {
    if (tabFromUrl === "tickets") {
      const ticketId = searchParams.get("ticketId");
      navigate(
        ticketId
          ? `/support-tickets?ticketId=${encodeURIComponent(ticketId)}`
          : "/support-tickets",
        { replace: true }
      );
    }
  }, [tabFromUrl, searchParams, navigate]);

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    phone: "",
    address: "",
    avatar: null,
  });

  const [receiveEmail, setReceiveEmail] = useState(true);
  const [emailToggleLoading, setEmailToggleLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [activeTab, setActiveTab] = useState(() => {
    if (tabFromUrl === "security") return "password";
    return ["info", "password", "address"].includes(tabFromUrl)
      ? tabFromUrl
      : "info";
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  // Release blob URLs created for avatar previews
  useEffect(() => {
    return () => {
      if (typeof preview === "string" && preview.startsWith("blob:")) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);
  const [avatarLoading, setAvatarLoading] = useState(false);

  useEffect(() => {
    if (tabFromUrl === "security") {
      setActiveTab("password");
    } else if (tabFromUrl && ["info", "password", "address"].includes(tabFromUrl)) {
      setActiveTab(tabFromUrl);
    }
  }, [tabFromUrl]);

  const updateProfileMutation = useUpdateProfileMutation();

  useEffect(() => {
    if (user) {
      setFormData({
        username: user.username || "",
        email: user.email || "",
        phone: user.phone || "",
        address: user.address || "",
        avatar: user.avatar || null,
      });
      setPreview(user.avatar || null);
      setReceiveEmail(user.receiveEmail !== false);
    }
  }, [user]);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleToggleEmailNotification = useCallback(async () => {
    if (!user?.id) return;
    const nextVal = !receiveEmail;
    setEmailToggleLoading(true);
    try {
      const res = await updateUserApi({ id: user.id, receiveEmail: nextVal });
      if (res.errCode === 0) {
        setReceiveEmail(nextVal);
        dispatch(updateUser({ ...user, receiveEmail: nextVal }));
        showSuccessToast(
          nextVal
            ? t("profilePage.emailNotifEnabledToast")
            : t("profilePage.emailNotifDisabledToast"),
        );
      } else {
        showErrorToast(res.errMessage, t("profilePage.emailUpdateFail"));
      }
    } catch (error) {
      showErrorToast(error, t("profilePage.emailUpdateErr"));
      console.error(error);
    } finally {
      setEmailToggleLoading(false);
    }
  }, [user, receiveEmail, dispatch, t]);

  const handleSave = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const hasFile = formData.avatar instanceof File;
      let res;

      if (hasFile) {
        const data = new FormData();
        data.append("id", user.id);
        data.append("username", formData.username);
        data.append("email", formData.email);
        data.append("phone", formData.phone);
        data.append("address", formData.address);
        data.append("receiveEmail", receiveEmail);
        data.append("avatar", formData.avatar);
        res = await updateUserApi(data, true);
      } else {
        res = await updateUserApi({ id: user.id, ...formData, receiveEmail });
      }

      if (res.errCode === 0) {
        showSuccessToast(t("profilePage.infoUpdateSuccess"));
        dispatch(updateUser(res.data));
        setIsEditing(false);
      } else {
        showErrorToast(res.errMessage, t("profilePage.infoUpdateFail"));
      }
    } catch (error) {
      showErrorToast(error, t("profilePage.infoUpdateFail"));
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [user, formData, receiveEmail, dispatch, t]);

  const handleFileChange = useCallback((e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreview(URL.createObjectURL(file));
    }
  }, []);

  const handleAvatarUpload = useCallback(async () => {
    if (!selectedFile) return showErrorToast(t("profilePage.avatarNoFile"));
    setAvatarLoading(true);

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result;
      try {
        const res = await updateUserApi({ id: user.id, avatar: base64 });
        if (res.errCode === 0) {
          showSuccessToast(t("profilePage.avatarSuccess"));
          setFormData((prev) => ({ ...prev, avatar: res.data.avatar }));
          setPreview(res.data.avatar);
          dispatch(updateUser({ ...user, avatar: res.data.avatar }));
          setShowAvatarModal(false);
        } else {
          showErrorToast(res.errMessage, t("profilePage.avatarFail"));
        }
      } catch (err) {
        showErrorToast(err, t("profilePage.avatarErr"));
      } finally {
        setAvatarLoading(false);
      }
    };
    reader.readAsDataURL(selectedFile);
  }, [selectedFile, user, dispatch, t]);

  if (loading && !formData.username) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 dark:bg-dark-bg gap-4 p-6">
        <Loader size="lg" className="text-primary" />
        <p className="text-slate-400 dark:text-dark-text-secondary font-black uppercase tracking-widest text-[11px] animate-pulse">
          {t("profilePage.loadingProfile")}
        </p>
      </div>
    );
  }

  return (
    <AccountLayout
      title={t("profilePage.metaTitle")}
      subtitle={t("profilePage.subtitle")}
    >
      <div className="space-y-6">
        <ProfileHeroCard
          user={user}
          formData={formData}
          isEditing={isEditing}
          onToggleEdit={() => {
            if (activeTab !== "info") {
              setSearchParams({ tab: "info" }, { replace: true });
            }
            setIsEditing((prev) => !prev);
          }}
          onOpenAvatarModal={() => setShowAvatarModal(true)}
          onOpenPasswordModal={() =>
            setSearchParams({ tab: "password" }, { replace: true })
          }
          onSwitchTab={(tab) => setSearchParams({ tab }, { replace: true })}
        />

        <AnimatePresence mode="wait">
          {activeTab === "info" ? (
            <ProfileInfoTab
              user={user}
              formData={formData}
              isEditing={isEditing}
              onStartEdit={() => setIsEditing(true)}
              onSwitchTab={(tab) => setSearchParams({ tab }, { replace: true })}
              onChange={handleChange}
              onCancelEdit={() => {
                setIsEditing(false);
                if (user) {
                  setFormData({
                    username: user.username || "",
                    email: user.email || "",
                    phone: user.phone || "",
                    address: user.address || "",
                    avatar: user.avatar || null,
                  });
                }
              }}
              onSave={handleSave}
              loading={loading || updateProfileMutation.isPending}
              receiveEmail={receiveEmail}
              emailToggleLoading={emailToggleLoading}
              onToggleEmailNotification={handleToggleEmailNotification}
            />
          ) : activeTab === "address" ? (
            <Motion.div
              key="address"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className="bg-white dark:bg-dark-surface rounded-2xl p-5 sm:p-6 md:p-8 border border-surface-200 dark:border-dark-border"
            >
              <AddressManager />
            </Motion.div>
          ) : (
            <Motion.div
              key="password"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <ChangePasswordTab />
              <ProfileSecurityTab
                receiveEmail={receiveEmail}
                emailToggleLoading={emailToggleLoading}
                onToggleEmailNotification={handleToggleEmailNotification}
                onOpenPasswordModal={() => setShowPasswordModal(true)}
                twoFactorEnabled={Boolean(user?.twoFactorEnabled)}
                onTwoFactorChanged={(enabled) => {
                  dispatch(updateUser({ twoFactorEnabled: enabled }));
                }}
              />
            </Motion.div>
          )}
        </AnimatePresence>
      </div>

      <ProfileAvatarModal
        isOpen={showAvatarModal}
        onClose={() => setShowAvatarModal(false)}
        preview={preview}
        avatarLoading={avatarLoading}
        onFileChange={handleFileChange}
        onUpload={handleAvatarUpload}
      />

      <ChangePasswordModal
        show={showPasswordModal}
        onHide={() => setShowPasswordModal(false)}
        userId={user?.id}
      />
    </AccountLayout>
  );
};

export default Profile;
