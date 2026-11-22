import { createContext, useContext, useEffect, useMemo, useState } from "react";

import { Drawer } from "@base-ui/react/drawer";

import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleDashed,
  CircleX,
  Copy,
  ExternalLink,
  LoaderCircle,
  PlayCircle,
  TriangleAlert,
  X,
} from "lucide-react";

import { useAuth } from "../lib/auth";
import { themeOptions, useTheme } from "../lib/theme";
import {
  type ExternalApiKey,
  type SyncRun,
  useApiKeysQuery,
  useClearResponseCacheMutation,
  useCreateApiKeyMutation,
  useRevokeApiKeyMutation,
  useSetPasswordMutation,
  useSetPublicMutation,
  useSetWereadApiKeyMutation,
  useStartSyncMutation,
  useSyncRunQuery,
  useSyncRunsQuery,
} from "../lib/queries";
import { Button } from "./ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Switch } from "./ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { SealMark } from "./editorial";
import { cn } from "../lib/utils";
import { formatDate, formatNumber } from "@/lib/format.ts";
import { useMediaQuery } from "@/lib/use-media-query";

type SettingsTab = "sync" | "account" | "appearance" | "about";

const SETTINGS_TABS: Array<{ value: SettingsTab; label: string }> = [
  { value: "account", label: "账户" },
  { value: "sync", label: "同步" },
  { value: "appearance", label: "外观" },
  { value: "about", label: "关于" },
];

export function SettingsDialog({
  open,
  onOpenChange,
  initialTab = "account",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTab?: SettingsTab;
}) {
  const auth = useAuth();
  const { theme, setTheme } = useTheme();
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [externalApiKeyName, setExternalApiKeyName] = useState("");
  const [createdExternalApiKey, setCreatedExternalApiKey] = useState("");
  const [copiedKey, setCopiedKey] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [settingsMessage, setSettingsMessage] = useState("");
  const [selectedRunId, setSelectedRunId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const runsQuery = useSyncRunsQuery(open && auth.authenticated);
  const startSyncMutation = useStartSyncMutation();
  const setPublicMutation = useSetPublicMutation();
  const setPasswordMutation = useSetPasswordMutation();
  const setApiKeyMutation = useSetWereadApiKeyMutation();
  const apiKeysQuery = useApiKeysQuery(open && auth.authenticated);
  const createApiKeyMutation = useCreateApiKeyMutation();
  const revokeApiKeyMutation = useRevokeApiKeyMutation();
  const clearResponseCacheMutation = useClearResponseCacheMutation();
  const runs = useMemo(() => runsQuery.data ?? [], [runsQuery.data]);
  const currentRun: SyncRun | null =
    runs.find((item) => item.status === "queued" || item.status === "running") ?? runs[0] ?? null;
  const effectiveRunId = selectedRunId ?? currentRun?.id ?? null;
  const selectedRun = runs.find((item) => item.id === effectiveRunId) ?? null;
  const runQuery = useSyncRunQuery(effectiveRunId, open && auth.authenticated && effectiveRunId !== null);
  const run: SyncRun | null = runQuery.data ?? selectedRun ?? currentRun;
  const syncBusy = runs.some((item) => item.status === "queued" || item.status === "running");

  useEffect(() => {
    if (open && selectedRunId === null && currentRun) {
      setSelectedRunId(currentRun.id);
    }
  }, [currentRun, open, selectedRunId]);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!settingsMessage) return;
    const timer = window.setTimeout(() => setSettingsMessage(""), 4000);
    return () => window.clearTimeout(timer);
  }, [settingsMessage]);

  useEffect(() => {
    setCopiedKey(false);
  }, [createdExternalApiKey]);

  async function handleLogin() {
    const ok = await auth.login(password);
    if (!ok) {
      setLoginError("密码错误");
      return;
    }
    setLoginError("");
    setPassword("");
  }

  async function savePassword() {
    setSettingsMessage("");
    try {
      await setPasswordMutation.mutateAsync(newPassword);
      setNewPassword("");
      setSettingsMessage("密码已更新。");
    } catch {
      // The mutation error is rendered inline.
    }
  }

  async function saveApiKey() {
    setSettingsMessage("");
    try {
      await setApiKeyMutation.mutateAsync(apiKey);
      setApiKey("");
      setSettingsMessage("Weread API key 已保存。");
    } catch {
      // The mutation error is rendered inline.
    }
  }

  async function createExternalApiKey() {
    setSettingsMessage("");
    try {
      const result = await createApiKeyMutation.mutateAsync(externalApiKeyName.trim());
      setCreatedExternalApiKey(result.key);
      setExternalApiKeyName("");
    } catch {
      // The mutation error is rendered inline.
    }
  }

  async function startSync() {
    try {
      const result = await startSyncMutation.mutateAsync();
      setSelectedRunId(result.runId);
    } catch {
      // The button state reflects the failed mutation.
    }
  }

  async function copyExternalApiKey() {
    try {
      await navigator.clipboard.writeText(createdExternalApiKey);
      setCopiedKey(true);
      window.setTimeout(() => setCopiedKey(false), 2000);
    } catch {
      setSettingsMessage("复制失败，请手动选择 key。");
    }
  }

  const isDesktop = useMediaQuery("(min-width: 640px)");

  return (
    <SettingsSurface open={open} onOpenChange={onOpenChange} isDesktop={isDesktop}>
      <div className="shrink-0 px-5 sm:px-7">
        <div className="flex items-center justify-between gap-4 pb-3.5 pt-1 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <SealMark className="size-7 text-[12px]">设</SealMark>
            <div className="min-w-0">
              <DialogTitle className="truncate font-display text-[19px] font-normal leading-none tracking-[-0.01em]">
                设置
              </DialogTitle>
              <DialogDescription className="mt-1.5 truncate font-mono text-[10px] text-muted-foreground">
                阅读年鉴 · 本机设置
              </DialogDescription>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  auth.authenticated ? "bg-brand" : "bg-muted-foreground/40",
                )}
                aria-hidden
              />
              {auth.authenticated ? "已登录" : "未登录"}
            </span>
            <DialogClose
              aria-label="关闭设置"
              className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" strokeWidth={1.5} />
            </DialogClose>
          </div>
        </div>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as SettingsTab)}
        className="flex min-h-0 flex-1 flex-col gap-0"
      >
        <TabsList
          variant="line"
          activateOnFocus
          className="h-auto! w-full! shrink-0 justify-start gap-7 rounded-none border-0 bg-transparent px-5 sm:px-7"
        >
          {SETTINGS_TABS.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="group relative h-auto! flex-none! rounded-none! border-0! bg-transparent! px-0! pt-1! pb-2.5! text-[13px]! font-normal! text-muted-foreground! shadow-none! after:hidden! data-[active]:bg-transparent! data-[active]:font-medium! data-[active]:text-foreground!"
            >
              {tab.label}
              <span
                aria-hidden
                className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-brand opacity-0 transition-opacity duration-150 group-data-[active]:opacity-100"
              />
            </TabsTrigger>
          ))}
        </TabsList>

        <SettingsBody>
          <TabsContent value="account" className="m-0 min-w-0 outline-none">
            <AccountSettings
              authenticated={auth.authenticated}
              loginPending={auth.loginPending}
              logoutPending={auth.logoutPending}
              public={auth.public}
              passwordChanged={auth.passwordChanged}
              hasApiKey={auth.hasApiKey}
              password={password}
              newPassword={newPassword}
              apiKey={apiKey}
              externalApiKeyName={externalApiKeyName}
              createdExternalApiKey={createdExternalApiKey}
              copiedKey={copiedKey}
              externalApiKeys={apiKeysQuery.data ?? []}
              loginError={loginError}
              settingsMessage={settingsMessage}
              passwordPending={setPasswordMutation.isPending}
              apiKeyPending={setApiKeyMutation.isPending}
              publicPending={setPublicMutation.isPending}
              passwordError={setPasswordMutation.error}
              apiKeyError={setApiKeyMutation.error}
              externalApiKeyPending={createApiKeyMutation.isPending}
              revokeApiKeyPending={revokeApiKeyMutation.isPending}
              externalApiKeysPending={apiKeysQuery.isPending}
              clearCachePending={clearResponseCacheMutation.isPending}
              externalApiKeyError={createApiKeyMutation.error ?? revokeApiKeyMutation.error}
              onPasswordChange={setPassword}
              onNewPasswordChange={setNewPassword}
              onApiKeyChange={setApiKey}
              onExternalApiKeyNameChange={setExternalApiKeyName}
              onLogin={() => void handleLogin()}
              onSavePassword={() => void savePassword()}
              onSaveApiKey={() => void saveApiKey()}
              onCreateExternalApiKey={() => void createExternalApiKey()}
              onRevokeExternalApiKey={(id) => revokeApiKeyMutation.mutate(id)}
              onClearCache={() =>
                clearResponseCacheMutation.mutate(undefined, {
                  onSuccess: () => setSettingsMessage("缓存已清空。"),
                })
              }
              onTogglePublic={() => setPublicMutation.mutate(!auth.public)}
              onLogout={() => void auth.logout()}
              onCopyExternalApiKey={() => void copyExternalApiKey()}
            />
          </TabsContent>

          <TabsContent value="sync" className="m-0 min-w-0 outline-none">
            <SyncSettings
              hasApiKey={auth.hasApiKey}
              passwordChanged={auth.passwordChanged}
              run={run}
              runs={runs}
              runsPending={runsQuery.isLoading}
              effectiveRunId={effectiveRunId}
              syncBusy={syncBusy}
              startPending={startSyncMutation.isPending}
              onStartSync={() => void startSync()}
              onSelectRun={setSelectedRunId}
            />
          </TabsContent>

          <TabsContent value="appearance" className="m-0 min-w-0 outline-none">
            <AppearanceSettings activeTheme={theme} onThemeChange={setTheme} />
          </TabsContent>

          <TabsContent value="about" className="m-0 min-w-0 outline-none">
            <AboutSettings />
          </TabsContent>
        </SettingsBody>
      </Tabs>
    </SettingsSurface>
  );
}

function SettingsSurface({
  open,
  onOpenChange,
  isDesktop,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isDesktop: boolean;
  children: React.ReactNode;
}) {
  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent variant="panel" showCloseButton={false}>
          <SettingsScrollContext.Provider value="div">{children}</SettingsScrollContext.Provider>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Backdrop
          data-slot="drawer-backdrop"
          className="fixed inset-0 z-50 bg-black/50 transition-opacity duration-300 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0"
        />
        <Drawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden">
          <Drawer.Popup
            data-slot="drawer-popup"
            className="flex h-[min(90dvh,800px)] w-full flex-col rounded-t-2xl bg-background outline-none"
          >
            <div
              aria-hidden
              data-slot="drawer-handle"
              className="mx-auto mt-2.5 mb-1 h-1 w-9 shrink-0 rounded-full bg-foreground/15"
            />
            <SettingsScrollContext.Provider value={Drawer.Content as React.ElementType}>
              {children}
            </SettingsScrollContext.Provider>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

const SettingsScrollContext = createContext<React.ElementType>("div");

function SettingsBody({ children }: { children: React.ReactNode }) {
  const ScrollBody = useContext(SettingsScrollContext);

  return (
    <ScrollBody className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-[calc(env(safe-area-inset-bottom)+16px)] sm:px-7 sm:pt-5 sm:pb-6">
      {children}
    </ScrollBody>
  );
}

function SettingsSection({
  title,
  meta,
  children,
}: {
  title: string;
  meta?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-6 first:mt-0">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="flex items-center gap-2 text-[13px] font-medium">
          <span className="size-1.5 rounded-full bg-brand" aria-hidden />
          {title}
        </h3>
        {meta ? <span className="font-mono text-[10px] text-muted-foreground">{meta}</span> : null}
      </div>
      <div className="mt-2.5 overflow-hidden rounded-xl bg-card shadow-[var(--surface-shadow)]">{children}</div>
    </section>
  );
}

function SettingsRow({
  title,
  description,
  status,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  status?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-3 px-4 py-4 sm:grid-cols-[170px_minmax(0,1fr)] sm:gap-6 sm:px-5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h4 className="text-[12.5px] font-medium leading-5">{title}</h4>
          {status}
        </div>
        {description ? (
          <p className="mt-0.5 text-[11.5px] leading-5 text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  status,
  disabled,
  onCheckedChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  status?: React.ReactNode;
  disabled?: boolean;
  onCheckedChange: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-5 px-4 py-4 sm:px-5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h4 className="text-[12.5px] font-medium leading-5">{title}</h4>
          {status}
        </div>
        <p className="mt-0.5 text-[11.5px] leading-5 text-muted-foreground">{description}</p>
      </div>
      <Switch
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
        aria-label={title}
        className="mt-0.5"
      />
    </div>
  );
}

function StatusMark({ tone = "muted", children }: { tone?: "muted" | "primary"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-mono text-[10px]",
        tone === "primary" ? "text-primary" : "text-muted-foreground",
      )}
    >
      <span
        className={cn("size-1 rounded-full", tone === "primary" ? "bg-brand" : "bg-muted-foreground/40")}
        aria-hidden
      />
      {children}
    </span>
  );
}

function FieldInput({ className, ...props }: React.ComponentProps<typeof Input>) {
  return <Input className={cn("h-9 bg-background", className)} {...props} />;
}

function AccountSettings({
  authenticated,
  loginPending,
  logoutPending,
  public: isPublic,
  passwordChanged,
  hasApiKey,
  password,
  newPassword,
  apiKey,
  externalApiKeyName,
  createdExternalApiKey,
  copiedKey,
  externalApiKeys,
  loginError,
  settingsMessage,
  passwordPending,
  apiKeyPending,
  publicPending,
  passwordError,
  apiKeyError,
  externalApiKeyPending,
  revokeApiKeyPending,
  externalApiKeysPending,
  clearCachePending,
  externalApiKeyError,
  onPasswordChange,
  onNewPasswordChange,
  onApiKeyChange,
  onExternalApiKeyNameChange,
  onLogin,
  onSavePassword,
  onSaveApiKey,
  onCreateExternalApiKey,
  onRevokeExternalApiKey,
  onClearCache,
  onTogglePublic,
  onLogout,
  onCopyExternalApiKey,
}: {
  authenticated: boolean;
  loginPending: boolean;
  logoutPending: boolean;
  public: boolean;
  passwordChanged: boolean;
  hasApiKey: boolean;
  password: string;
  newPassword: string;
  apiKey: string;
  externalApiKeyName: string;
  createdExternalApiKey: string;
  copiedKey: boolean;
  externalApiKeys: ExternalApiKey[];
  loginError: string;
  settingsMessage: string;
  passwordPending: boolean;
  apiKeyPending: boolean;
  publicPending: boolean;
  passwordError: unknown;
  apiKeyError: unknown;
  externalApiKeyPending: boolean;
  revokeApiKeyPending: boolean;
  externalApiKeysPending: boolean;
  clearCachePending: boolean;
  externalApiKeyError: unknown;
  onPasswordChange: (value: string) => void;
  onNewPasswordChange: (value: string) => void;
  onApiKeyChange: (value: string) => void;
  onExternalApiKeyNameChange: (value: string) => void;
  onLogin: () => void;
  onSavePassword: () => void;
  onSaveApiKey: () => void;
  onCreateExternalApiKey: () => void;
  onRevokeExternalApiKey: (id: number) => void;
  onClearCache: () => void;
  onTogglePublic: () => void;
  onLogout: () => void;
  onCopyExternalApiKey: () => void;
}) {
  if (!authenticated) {
    return (
      <div className="mx-auto w-full max-w-sm py-4">
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="size-1.5 rounded-full bg-brand" aria-hidden />
          需要登录
        </div>
        <h3 className="mt-3 font-serif text-[26px] leading-tight">管理这台机器的阅读数据</h3>
        <p className="mt-2 text-[12.5px] leading-6 text-muted-foreground">
          输入密码后可以修改同步设置、API key 与数据可见性。密码只保存在本机。
        </p>

        <form
          className="mt-6 flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            onLogin();
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="settings-password" className="text-[11px] text-muted-foreground">
              密码
            </Label>
            <FieldInput
              id="settings-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => onPasswordChange(event.target.value)}
              placeholder="输入密码"
              className="h-10"
            />
          </div>
          <Button type="submit" className="h-10 w-full" disabled={loginPending}>
            {loginPending ? "登录中…" : "登录"}
          </Button>
          {loginError ? <Notice tone="error">{loginError}</Notice> : null}
        </form>

        <p className="mt-5 font-mono text-[10px] leading-5 text-muted-foreground">
          单用户实例 · 密码只保存在这台机器
        </p>
      </div>
    );
  }

  return (
    <div className="pb-2">
      {settingsMessage ? <Notice tone="success">{settingsMessage}</Notice> : null}

      <SettingsSection title="账户安全" meta="本机实例">
        <SettingsRow
          title="修改密码"
          status={
            passwordChanged ? (
              <StatusMark>已修改</StatusMark>
            ) : (
              <StatusMark tone="primary">默认密码</StatusMark>
            )
          }
          description={passwordChanged ? "修改后，下次登录使用新密码。" : "仍在使用初始密码，建议先修改。"}
        >
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              onSavePassword();
            }}
          >
            <FieldInput
              id="settings-new-password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => onNewPasswordChange(event.target.value)}
              placeholder="新密码，至少 4 位"
              className="min-w-0 flex-1"
            />
            <Button
              type="submit"
              className="shrink-0"
              disabled={passwordPending || newPassword.trim().length < 4}
            >
              {passwordPending ? "保存中…" : "保存"}
            </Button>
          </form>
          {passwordError ? (
            <div className="mt-2">
              <Notice tone="error">
                {passwordError instanceof Error ? passwordError.message : "保存失败"}
              </Notice>
            </div>
          ) : null}
        </SettingsRow>

        <SettingsRow title="退出登录" description="退出后需要密码才能再次管理。">
          <div className="flex sm:justify-end">
            <Button variant="outline" className="w-full sm:w-auto" onClick={onLogout} disabled={logoutPending}>
              {logoutPending ? "退出中…" : "退出"}
            </Button>
          </div>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection title="微信读书" meta="数据来源">
        <SettingsRow
          title="Weread API key"
          status={
            <StatusMark tone={hasApiKey ? "primary" : "muted"}>
              {hasApiKey ? "已配置" : "未配置"}
            </StatusMark>
          }
          description={
            <>
              用于读取书架与阅读记录。
              <a
                href="https://weread.qq.com/r/weread-skills"
                target="_blank"
                rel="noreferrer"
                className="mt-1 flex w-fit items-center gap-0.5 font-mono text-[10px] text-primary underline-offset-2 hover:underline"
              >
                获取 key
                <ExternalLink className="size-2.5" strokeWidth={1.5} />
              </a>
            </>
          }
        >
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              onSaveApiKey();
            }}
          >
            <FieldInput
              id="settings-api-key"
              type="password"
              value={apiKey}
              onChange={(event) => onApiKeyChange(event.target.value)}
              placeholder={hasApiKey ? "输入新的 key 以替换" : "wrk-..."}
              className="min-w-0 flex-1"
            />
            <Button type="submit" className="shrink-0" disabled={apiKeyPending || apiKey.trim().length === 0}>
              {apiKeyPending ? "保存中…" : "保存"}
            </Button>
          </form>
          {apiKeyError ? (
            <div className="mt-2">
              <Notice tone="error">{apiKeyError instanceof Error ? apiKeyError.message : "保存失败"}</Notice>
            </div>
          ) : null}
        </SettingsRow>
      </SettingsSection>

      <SettingsSection title="数据与接口" meta="访问与缓存">
        <ToggleRow
          title="公开阅读数据"
          description="允许未登录的访客查看年度与档案。"
          checked={isPublic}
          disabled={publicPending}
          onCheckedChange={onTogglePublic}
          status={<StatusMark>{isPublic ? "公开" : "仅自己"}</StatusMark>}
        />

        <SettingsRow title="对外 API key" description="供外部程序读取公开数据。">
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              onCreateExternalApiKey();
            }}
          >
            <FieldInput
              value={externalApiKeyName}
              onChange={(event) => onExternalApiKeyNameChange(event.target.value)}
              placeholder="key 名称，例如 dashboard"
              className="min-w-0 flex-1"
            />
            <Button
              type="submit"
              className="shrink-0"
              disabled={externalApiKeyPending || externalApiKeyName.trim().length === 0}
            >
              {externalApiKeyPending ? "创建中…" : "创建"}
            </Button>
          </form>

          {createdExternalApiKey ? (
            <div className="mt-3 rounded-lg bg-accent px-3 py-2.5">
              <div className="flex items-start justify-between gap-3">
                <code className="min-w-0 break-all font-mono text-[11px] leading-5">{createdExternalApiKey}</code>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={onCopyExternalApiKey}
                  className="shrink-0 text-primary hover:text-primary"
                >
                  {copiedKey ? <Check className="size-3" strokeWidth={2} /> : <Copy className="size-3" strokeWidth={1.6} />}
                  {copiedKey ? "已复制" : "复制"}
                </Button>
              </div>
              <p className="mt-1.5 text-[10px] leading-4 text-muted-foreground">
                仅显示一次。请求时使用 Authorization: Bearer 或 x-api-key。
              </p>
            </div>
          ) : null}

          {externalApiKeyError ? (
            <div className="mt-2">
              <Notice tone="error">
                {externalApiKeyError instanceof Error ? externalApiKeyError.message : "API key 操作失败"}
              </Notice>
            </div>
          ) : null}

          <div className="mt-3">
            {externalApiKeysPending ? (
              <p className="text-[11px] text-muted-foreground">正在读取 API key…</p>
            ) : null}
            {!externalApiKeysPending && externalApiKeys.length === 0 ? (
              <p className="text-[11px] text-muted-foreground">还没有创建过 key。</p>
            ) : null}
            <div className="space-y-1">
              {externalApiKeys.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-lg bg-background/60 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[12px]">{item.name}</p>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground">
                      {item.prefix}… ·{" "}
                      {item.lastUsedAt ? `最近使用 ${formatDate(item.lastUsedAt)}` : "未使用"}
                    </p>
                  </div>
                  <Button
                    size="xs"
                    variant="ghost"
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                    disabled={revokeApiKeyPending}
                    onClick={() => onRevokeExternalApiKey(item.id)}
                  >
                    撤销
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </SettingsRow>

        <SettingsRow title="响应缓存" description="清空后，下次同步会重新向微信读书请求数据。">
          <div className="flex sm:justify-end">
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={onClearCache}
              disabled={clearCachePending}
            >
              {clearCachePending ? "清理中…" : "清空缓存"}
            </Button>
          </div>
        </SettingsRow>
      </SettingsSection>
    </div>
  );
}

function AppearanceSettings({
  activeTheme,
  onThemeChange,
}: {
  activeTheme: string;
  onThemeChange: (theme: (typeof themeOptions)[number]["value"]) => void;
}) {
  return (
    <div className="pb-2">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="flex items-center gap-2 text-[15px] font-medium">
          <span className="size-1.5 rounded-full bg-brand" aria-hidden />
          界面主题
        </h3>
        <span className="font-mono text-[10px] text-muted-foreground">立即生效</span>
      </div>
      <p className="mt-2 max-w-md text-[12px] leading-6 text-muted-foreground">
        四种配色，选择读起来最舒服的一种。主题只保存在这台设备。
      </p>

      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        {themeOptions.map((option) => {
          const active = option.value === activeTheme;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onThemeChange(option.value)}
              className={cn(
                "relative flex flex-col gap-3 rounded-xl border p-3.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "border-primary bg-primary/[0.04]"
                  : "border-transparent bg-card shadow-[var(--surface-shadow)] hover:border-foreground/15",
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium">{option.label}</span>
                <span
                  className={cn(
                    "flex size-4 items-center justify-center rounded-full border",
                    active ? "border-primary bg-primary text-primary-foreground" : "border-border text-transparent",
                  )}
                >
                  <Check className="size-2.5" strokeWidth={2.5} />
                </span>
              </span>
              <span className="flex h-7 overflow-hidden rounded-md border border-border/50">
                {option.swatches.map((swatch) => (
                  <span key={swatch} className="h-full flex-1" style={{ backgroundColor: swatch }} />
                ))}
              </span>
              <span className="text-[10.5px] leading-4 text-muted-foreground">{option.description}</span>
            </button>
          );
        })}
      </div>

      <p className="mt-4 font-mono text-[10px] text-muted-foreground">主题保存在本机浏览器。</p>
    </div>
  );
}

function SyncSettings({
  hasApiKey,
  passwordChanged,
  run,
  runs,
  runsPending,
  effectiveRunId,
  syncBusy,
  startPending,
  onStartSync,
  onSelectRun,
}: {
  hasApiKey: boolean;
  passwordChanged: boolean;
  run: SyncRun | null;
  runs: SyncRun[];
  runsPending: boolean;
  effectiveRunId: number | null;
  syncBusy: boolean;
  startPending: boolean;
  onStartSync: () => void;
  onSelectRun: (runId: number) => void;
}) {
  const latest = runs[0] ?? null;
  const blockedReason = !passwordChanged
    ? "请先登录并修改默认密码。"
    : !hasApiKey
      ? "请先在「账户」中配置 Weread API key。"
      : "";
  const phaseGroups = getSyncPhaseGroups(run);
  const activePhaseId = run?.phase ?? "";
  const taskTotal = run ? run.progressTotal || phaseGroups.reduce((sum, phase) => sum + phase.totalTask, 0) : 0;
  const taskDone = run ? run.progressCurrent || phaseGroups.reduce((sum, phase) => sum + phase.finishedTask, 0) : 0;
  const failedTotal = phaseGroups.reduce((sum, phase) => sum + phase.failedTask, 0);
  const statusTone =
    run?.status === "failed"
      ? "text-destructive"
      : run?.status === "success" || run?.status === "running"
        ? "text-primary"
        : "text-muted-foreground";

  return (
    <div className="pb-2">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-[15px] font-medium">
            <span className="size-1.5 rounded-full bg-brand" aria-hidden />
            同步任务
          </h3>
          <p className="mt-1 text-[11.5px] leading-5 text-muted-foreground">
            {runsPending
              ? "正在读取同步记录…"
              : runs.length > 0
                ? `共 ${formatNumber(runs.length)} 次记录`
                : "还没有同步记录"}
            {latest ? ` · 最近 ${formatRunStamp(latest.requestedAt)}` : ""}
          </p>
        </div>
        <Button
          onClick={onStartSync}
          disabled={!passwordChanged || !hasApiKey || startPending || syncBusy}
          title={blockedReason || undefined}
        >
          {startPending || syncBusy ? "同步中…" : "开始同步"}
        </Button>
      </div>

      {blockedReason ? (
        <div className="mt-3">
          <Notice tone="warning">{blockedReason}</Notice>
        </div>
      ) : null}

      {runs.length > 0 ? (
        <div className="no-scrollbar -mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {runs.map((item) => {
            const active = item.id === effectiveRunId;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "true" : undefined}
                onClick={() => onSelectRun(item.id)}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-left transition-colors",
                  active
                    ? "bg-card text-foreground shadow-[var(--surface-shadow)]"
                    : "text-muted-foreground hover:bg-card/60 hover:text-foreground",
                )}
              >
                <RunStatusIcon status={item.status} />
                <span className="font-mono text-[11px] tabular-nums">#{item.id}</span>
                <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                  {formatRunStamp(item.requestedAt)}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}

      {run ? (
        <div className="mt-4 rounded-xl bg-card p-4 shadow-[var(--surface-shadow)] sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex min-w-0 items-center gap-2">
              <RunStatusIcon status={run.status} />
              <h4 className="truncate text-[13px] font-medium">第 {run.id} 次同步</h4>
              <span className={cn("font-mono text-[10px]", statusTone)}>{runStatusLabel(run.status)}</span>
            </div>
            <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
              {run.requestedAt ? formatRunFull(run.requestedAt) : "—"}
            </span>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
            <RunStat
              label="任务进度"
              value={taskTotal > 0 ? `${formatNumber(taskDone)} / ${formatNumber(taskTotal)}` : "—"}
            />
            <RunStat label="用时" value={formatRunDuration(run)} />
            <RunStat label="阶段" value={phaseGroups.length > 0 ? formatNumber(phaseGroups.length) : "—"} />
            <RunStat label="失败" value={phaseGroups.length > 0 ? formatNumber(failedTotal) : "—"} />
          </dl>

          {run.errorMessage ? (
            <div className="mt-3">
              <Notice tone="error">{run.errorMessage}</Notice>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="mt-4 rounded-xl bg-card p-5 text-center shadow-[var(--surface-shadow)]">
          <p className="text-[13px] font-medium">还没有同步记录</p>
          <p className="mx-auto mt-1 max-w-xs text-[11.5px] leading-5 text-muted-foreground">
            配置 API key 并完成第一次同步后，书架、阅读记录与阶段日志会出现在这里。
          </p>
        </div>
      )}

      {run ? (
        <div className="mt-6">
          <div className="flex items-baseline justify-between gap-3">
            <h4 className="flex items-center gap-2 text-[13px] font-medium">
              <span className="size-1.5 rounded-full bg-brand" aria-hidden />
              阶段日志
            </h4>
            <span className="font-mono text-[10px] text-muted-foreground">
              {phaseGroups.length > 0 ? `${phaseGroups.length} 个阶段` : "暂无"}
            </span>
          </div>

          {phaseGroups.length > 0 ? (
            <div className="mt-3">
              {phaseGroups.map((phase, index) => (
                <SyncPhaseStepView
                  key={phase.phaseId}
                  phase={phase}
                  index={index}
                  active={phase.phaseId === activePhaseId}
                  lastPhase={phaseGroups.length === index + 1}
                />
              ))}
            </div>
          ) : (
            <p className="mt-3 text-[11.5px] text-muted-foreground">
              {run.status === "queued" ? "任务排队中，日志会在开始后出现。" : "这次同步还没有阶段日志。"}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}

function RunStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10.5px] text-muted-foreground">{label}</dt>
      <dd className="mt-1 truncate font-mono text-[12px] tabular-nums">{value}</dd>
    </div>
  );
}

function AboutSettings() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center pb-4 text-center">
      <SealMark className="size-10 text-[17px]">读</SealMark>
      <div className="mt-5 font-display text-[32px] font-light leading-none tracking-[-0.03em]">Wereto</div>
      <p className="mt-2 text-[12px] text-muted-foreground">微信读书年度阅读年鉴</p>

      <div className="mt-7 w-full overflow-hidden rounded-xl bg-card px-4 text-left shadow-[var(--surface-shadow)]">
        <div className="flex items-center justify-between gap-4 py-3 text-[11.5px]">
          <span className="text-muted-foreground">版本</span>
          <span className="font-mono text-[10.5px]">0.1.0</span>
        </div>
        <div className="flex items-center justify-between gap-4 py-3 text-[11.5px]">
          <span className="text-muted-foreground">数据</span>
          <span>微信读书</span>
        </div>
        <a
          href="https://github.com/ktkongtong/wereto"
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between gap-4 py-3 text-[11.5px] transition-colors hover:text-primary"
        >
          <span className="text-muted-foreground">源码</span>
          <span className="inline-flex items-center gap-1">
            GitHub
            <ExternalLink className="size-3" strokeWidth={1.5} />
          </span>
        </a>
      </div>

      <p className="mt-5 font-mono text-[10px] leading-5 text-muted-foreground">本地部署 · 数据只保存在你的实例</p>
    </div>
  );
}

function RunStatusIcon({ status }: { status: string }) {
  if (status === "success") return <CheckCircle2 className="size-4 text-primary" aria-label="success" />;
  if (status === "failed") return <CircleX className="size-4 text-destructive" aria-label="failed" />;
  if (status === "running") return <LoaderCircle className="size-4 animate-spin text-primary" aria-label="running" />;
  return <CircleDashed className="size-4 text-muted-foreground" aria-label={status} />;
}

function SyncPhaseStepView({
  phase,
  index,
  active,
  lastPhase,
}: {
  phase: ReturnType<typeof getSyncPhaseGroups>[number];
  index: number;
  active: boolean;
  lastPhase: boolean;
}) {
  const [open, setOpen] = useState(active || phase.logs.some((log) => log.level === "error"));
  const done = phase.totalTask > 0 && phase.finishedTask >= phase.totalTask && phase.failedTask === 0;
  const failed = phase.failedTask > 0 || phase.logs.some((log) => log.level === "error");

  return (
    <section className="relative pb-1 pl-6">
      {!lastPhase ? (
        <span className="absolute left-[9px] top-5 bottom-0 w-px bg-border" aria-hidden />
      ) : null}
      <span
        className={cn(
          "absolute left-0 top-0.5 z-10 flex size-[18px] items-center justify-center rounded-full bg-background",
          failed ? "text-destructive" : active || done ? "text-primary" : "text-muted-foreground",
        )}
      >
        {failed ? (
          <CircleX className="size-4" strokeWidth={1.7} />
        ) : active ? (
          <PlayCircle className="size-4" strokeWidth={1.7} />
        ) : done ? (
          <CheckCircle2 className="size-4" strokeWidth={1.7} />
        ) : (
          <CircleDashed className="size-4" strokeWidth={1.7} />
        )}
      </span>

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full min-w-0 items-center justify-between gap-3 py-0.5 text-left outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span
            className={cn(
              "truncate text-[12.5px] leading-5",
              active || done ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {index + 1}. {phase.phaseName}
          </span>
          {active ? <span className="font-mono text-[9.5px] text-primary">进行中</span> : null}
          {failed ? <span className="font-mono text-[9.5px] text-destructive">有错误</span> : null}
        </span>
        <span className="flex shrink-0 items-center gap-2 font-mono text-[10px] tabular-nums text-muted-foreground">
          {phase.totalTask > 0 ? (
            <span>
              {phase.finishedTask}/{phase.totalTask}
            </span>
          ) : null}
          {open ? (
            <ChevronDown className="size-3.5" strokeWidth={1.6} />
          ) : (
            <ChevronRight className="size-3.5" strokeWidth={1.6} />
          )}
        </span>
      </button>

      {open ? (
        <div className="mt-1.5 space-y-1.5 pb-3">
          {phase.logs.length > 0 ? (
            phase.logs.map((log) => (
              <div
                key={log.id}
                className="grid grid-cols-[52px_minmax(0,1fr)] gap-2 text-[11px] leading-5"
              >
                <span className="font-mono tabular-nums text-muted-foreground">
                  {formatLogClock(log.createdAt)}
                </span>
                <span className={cn("min-w-0 break-words font-mono", log.level === "error" && "text-destructive")}>
                  {log.workerId && log.workerId !== "run" ? (
                    <span className="mr-1.5 inline-flex rounded-[3px] bg-muted px-1 text-[9px] text-muted-foreground">
                      {shortWorkerId(log.workerId)}
                    </span>
                  ) : null}
                  {log.message}
                </span>
              </div>
            ))
          ) : (
            <p className="text-[11px] text-muted-foreground">暂无日志</p>
          )}
        </div>
      ) : null}
    </section>
  );
}

function Notice({ tone, children }: { tone: "warning" | "error" | "success"; children: React.ReactNode }) {
  const Icon = tone === "error" ? CircleX : tone === "success" ? CheckCircle2 : TriangleAlert;

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-lg px-3 py-2 text-[11.5px] leading-5",
        tone === "error" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-foreground",
      )}
    >
      <Icon
        className={cn("mt-0.5 size-3.5 shrink-0", tone === "error" ? "text-destructive" : "text-primary")}
        strokeWidth={1.7}
      />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function runStatusLabel(status: string) {
  if (status === "success") return "已完成";
  if (status === "failed") return "失败";
  if (status === "running") return "同步中";
  if (status === "queued") return "排队中";
  return status;
}

function formatRunDuration(run: SyncRun) {
  const start = run.startedAt || run.requestedAt;
  if (!start) return "—";
  if (!run.finishedAt && run.status !== "running") return "等待开始";

  const end = run.finishedAt ?? Math.floor(Date.now() / 1000);
  const total = Math.max(0, end - start);
  if (total < 60) return `${total} 秒`;

  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  if (minutes < 60) return seconds > 0 ? `${minutes} 分 ${seconds} 秒` : `${minutes} 分钟`;

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest > 0 ? `${hours} 小时 ${rest} 分` : `${hours} 小时`;
}

function formatRunStamp(timestamp: number) {
  if (!timestamp) return "—";
  const date = new Date(timestamp * 1000);
  return `${pad(date.getMonth() + 1)}.${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatRunFull(timestamp: number) {
  if (!timestamp) return "—";
  const date = new Date(timestamp * 1000);
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function formatLogClock(timestamp: number) {
  if (!timestamp) return "";
  return new Date(timestamp * 1000).toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function shortWorkerId(workerId: string) {
  if (workerId.startsWith("chunk:")) {
    const parts = workerId.split(":");
    return `W${parts.at(-1) ?? ""}`;
  }
  return workerId;
}

function getSyncPhaseGroups(run: SyncRun | null) {
  if (!run) return [];
  if (run.phaseLogs && run.phaseLogs.length > 0) return run.phaseLogs;

  const logs = run.logs ?? [];
  const phaseIds = new Set<string>([
    ...logs.map((log) => log.phaseId ?? log.phase),
    ...Object.keys(run.phases ?? {}),
  ]);

  return Array.from(phaseIds).map((phaseId) => {
    const progress = run.phases?.[phaseId];
    const phaseLogs = logs.filter((log) => (log.phaseId ?? log.phase) === phaseId);
    const phaseName = phaseLogs[0]?.phaseName ?? phaseLogs[0]?.phase ?? phaseId;
    return {
      phaseId,
      phaseName,
      taskName: "task",
      totalWorkers: 0,
      runningWorkers: 0,
      totalTask: progress?.total ?? 0,
      runningTask: 0,
      finishedTask: progress?.completed ?? 0,
      failedTask: progress?.failed ?? 0,
      skippedTask: progress?.skipped ?? 0,
      logs: phaseLogs,
    };
  });
}
