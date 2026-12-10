import React, { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import {
  ListBase,
  ListContextProvider,
  ListView,
  Loading,
  useListContext,
} from "react-admin";
import { useThemeProps } from "@mui/material/styles";
import { useLocation } from "react-router-dom";

const defaultFilter = {};
const defaultAuthLoading = <Loading />;

const normalizePath = (pathname) => (pathname || "/").replace(/\/+$/, "") || "/";

/**
 * Guards ListContext.setFilters so that FilterLiveForm's unmount flush
 * (useDebouncedEvent's useLayoutEffect cleanup) cannot schedule a delayed
 * URL filter navigation back to the list route after the user has already
 * clicked a row or link to navigate away within the 500ms debounce window.
 */
const SafeListContextGuard = ({ disableSyncWithLocation, children }) => {
  const listContext = useListContext();
  const location = useLocation();
  const isMountedRef = useRef(true);
  const listPathnameRef = useRef(normalizePath(location.pathname));

  useLayoutEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const rawSetFilters = listContext?.setFilters;

  const safeSetFilters = useCallback(
    (filters, displayedFilters, debounce) => {
      if (!isMountedRef.current || typeof rawSetFilters !== "function") {
        return;
      }
      if (
        !disableSyncWithLocation &&
        typeof window !== "undefined" &&
        window.location.hash.startsWith("#/")
      ) {
        const currentHashPath = normalizePath(
          window.location.hash.slice(1).split("?")[0]
        );
        if (currentHashPath !== listPathnameRef.current) {
          return;
        }
      }
      return rawSetFilters(filters, displayedFilters, debounce);
    },
    [rawSetFilters, disableSyncWithLocation]
  );

  const guardedContext = useMemo(
    () => ({
      ...listContext,
      setFilters: safeSetFilters,
    }),
    [listContext, safeSetFilters]
  );

  return (
    <ListContextProvider value={guardedContext}>{children}</ListContextProvider>
  );
};

export const SafeList = (inProps) => {
  const {
    debounce,
    disableAuthentication,
    disableSyncWithLocation,
    exporter,
    filter = defaultFilter,
    filterDefaultValues,
    authLoading = defaultAuthLoading,
    loading,
    perPage = 10,
    queryOptions,
    resource,
    sort,
    storeKey,
    render,
    ...rest
  } = useThemeProps({
    props: inProps,
    name: "RaList",
  });

  if (!inProps.render && !inProps.children) {
    throw new Error("<SafeList> requires either a `render` prop or `children` prop");
  }

  return (
    <ListBase
      debounce={debounce}
      disableAuthentication={disableAuthentication}
      disableSyncWithLocation={disableSyncWithLocation}
      exporter={exporter}
      filter={filter}
      filterDefaultValues={filterDefaultValues}
      authLoading={authLoading}
      loading={loading}
      perPage={perPage}
      queryOptions={queryOptions}
      resource={resource}
      sort={sort}
      storeKey={storeKey}
      offline={false}
    >
      <SafeListContextGuard disableSyncWithLocation={disableSyncWithLocation}>
        <ListView {...rest} render={render} />
      </SafeListContextGuard>
    </ListBase>
  );
};
