import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { isStaffRole } from "../utils/rbac";

const CHORD_TIMEOUT_MS = 1200;

/**
 * Two-key navigation shortcuts ("G" followed by a target key):
 * - G -> H : Home (/)
 * - G -> D : Admin dashboard (/admin/dashboard, staff/admin only)
 * - G -> O : Orders (/admin/orders for staff, /orders for customer)
 * - G -> P : Products (/admin/products for staff, /product-list for customer)
 * - G -> W : Warranty (/admin/warranties for staff, /warranty-lookup for customer)
 */
export const useChordShortcuts = () => {
  const navigate = useNavigate();
  const user = useSelector((state) => state.user.user);
  const pendingRef = useRef(false);
  const timerRef = useRef(null);

  useEffect(() => {
    const clearPending = () => {
      pendingRef.current = false;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const handleKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        target?.isContentEditable
      ) {
        return;
      }

      const key = String(e.key || "").toLowerCase();
      const staff = Boolean(user && isStaffRole(user.role));

      if (!pendingRef.current) {
        if (key === "g") {
          pendingRef.current = true;
          timerRef.current = setTimeout(clearPending, CHORD_TIMEOUT_MS);
        }
        return;
      }

      clearPending();
      if (key === "h") {
        e.preventDefault();
        navigate("/");
      } else if (key === "d" && staff) {
        e.preventDefault();
        navigate("/admin/dashboard");
      } else if (key === "o") {
        e.preventDefault();
        navigate(staff ? "/admin/orders" : "/orders");
      } else if (key === "p") {
        e.preventDefault();
        navigate(staff ? "/admin/products" : "/product-list");
      } else if (key === "w") {
        e.preventDefault();
        navigate(staff ? "/admin/warranties" : "/warranty-lookup");
      } else if (key === "c") {
        e.preventDefault();
        navigate(staff ? "/admin/contacts" : "/cart");
      } else if (key === "f") {
        e.preventDefault();
        navigate(staff ? "/admin/live-chat" : "/flash-sale");
      } else if (key === "s") {
        e.preventDefault();
        navigate(staff ? "/admin/settings" : "/support-tickets");
      } else if (key === "v" && staff) {
        e.preventDefault();
        navigate("/admin/vouchers");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearPending();
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [navigate, user]);
};
