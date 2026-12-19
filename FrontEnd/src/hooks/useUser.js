import { useQuery } from "@tanstack/react-query";
import { getUserApi } from "../api/userApi";
import { useSelector } from "react-redux";

export const useCurrentUser = () => {
  const userRedux = useSelector((state) => state.user.user);
  const isInitializing = useSelector((state) => state.user.isInitializing);
  return useQuery({
    queryKey: ["me", userRedux?.id],
    queryFn: () => getUserApi(userRedux.id),
    enabled: !!userRedux?.id && !isInitializing,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });
};
