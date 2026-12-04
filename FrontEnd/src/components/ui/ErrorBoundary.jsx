import { AlertTriangle as FiAlertTriangle, RefreshCw as FiRefreshCw, Home as FiHome } from "lucide-react";
import React from "react";
import { withTranslation } from "react-i18next";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("[ErrorBoundary] Uncaught UI error:", error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = "/";
  };

  render() {
    const { t } = this.props;
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center bg-surface-50 dark:bg-dark-bg px-4 py-12">
          <div className="max-w-md w-full bg-white dark:bg-dark-surface border border-surface-200 dark:border-dark-border rounded-3xl p-8 text-center shadow-lg">
            <div className="size-16 rounded-2xl bg-rose-50 dark:bg-rose-900/20 text-rose-500 flex items-center justify-center mx-auto mb-5">
              <FiAlertTriangle size={32} />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
              {t("errorBoundary.title")}
            </h1>
            <p className="text-sm text-slate-500 dark:text-dark-text-secondary mb-6 leading-relaxed">
              {t("errorBoundary.description")}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-bold hover:opacity-90 transition cursor-pointer"
              >
                <FiRefreshCw size={16} /> {t("errorBoundary.reload")}
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-dark-border text-slate-700 dark:text-white text-sm font-bold hover:bg-slate-50 dark:hover:bg-dark-bg transition cursor-pointer"
              >
                <FiHome size={16} /> {t("errorBoundary.goHome")}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const TranslatedErrorBoundary = withTranslation("common")(ErrorBoundary);

export default TranslatedErrorBoundary;
