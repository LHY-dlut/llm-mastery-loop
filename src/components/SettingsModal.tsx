import React, { useState } from "react";
import { AppSettings } from "../types";
import { Download, Upload, AlertTriangle, X, Settings2, Package, FolderArchive, FolderOpen, Link, Unlink, RefreshCw, Database } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSettingsChange: (newSettings: AppSettings) => void;
  hasApiKey: boolean | null;
  onExport: () => void;
  onImportClick: () => void;
  onClearData: () => void;
  onExportVault?: () => Promise<void>;
  vaultExportCount?: number;
  vaultConnected?: boolean;
  vaultName?: string;
  vaultLastSync?: string;
  onConnectVault?: () => Promise<void>;
  onDisconnectVault?: () => Promise<void>;
  onRefreshCatalog?: () => void;
  onRebuildStudyCache?: () => Promise<void>;
  onClearStudyCache?: () => Promise<void>;
  onRestoreDefaultCatalog?: () => void;
  appVersion?: string;
}

export default function SettingsModal({
  isOpen,
  onClose,
  settings,
  onSettingsChange,
  hasApiKey,
  onExport,
  onImportClick,
  onClearData,
  onExportVault,
  vaultExportCount = 0,
  vaultConnected = false,
  vaultName,
  vaultLastSync,
  onConnectVault,
  onDisconnectVault,
  onRefreshCatalog,
  onRebuildStudyCache,
  onClearStudyCache,
  onRestoreDefaultCatalog,
  appVersion,
}: SettingsModalProps) {
  const [exportingVault, setExportingVault] = useState(false);
  const [connectingVault, setConnectingVault] = useState(false);
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 dark:bg-black/40 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="bg-white/90 dark:bg-[#1c1c1e]/90 backdrop-blur-xl w-full max-w-md rounded-[24px] shadow-2xl border border-white/20 dark:border-white/10 overflow-hidden flex flex-col"
          >
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100">
                <Settings2 className="w-5 h-5 text-indigo-500" />
                <span>全局设置 Settings</span>
              </div>
              <button onClick={onClose} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-500 dark:text-slate-400 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-8 overflow-y-auto max-h-[70vh]">
              {/* API Key Status */}
              <section className="space-y-3">
                <h3 className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">连接状态</h3>
                <div className="flex items-center justify-between p-3.5 rounded-[16px] bg-slate-50/50 dark:bg-black/20 border border-slate-100 dark:border-slate-800">
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">DeepSeek API</span>
                  {hasApiKey === true ? (
                    <span className="text-xs font-bold px-2.5 py-1 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 rounded-lg">Connected</span>
                  ) : hasApiKey === false ? (
                    <span className="text-xs font-bold px-2.5 py-1 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-lg">Not Configured</span>
                  ) : (
                    <span className="text-xs font-bold px-2.5 py-1 bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-lg">Checking...</span>
                  )}
                </div>
              </section>

              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">版本与缓存</h3>
                  {appVersion && <span className="text-[10px] font-mono text-slate-400">v{appVersion}</span>}
                </div>
                <div className="grid grid-cols-1 gap-2">
                  <button onClick={onRefreshCatalog} className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold">
                    <RefreshCw className="w-4 h-4 text-indigo-500" /> 更新训练目录
                  </button>
                  <button onClick={() => void onRebuildStudyCache?.()} className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold">
                    <Database className="w-4 h-4 text-indigo-500" /> 重建旧版学习卡
                  </button>
                  <button onClick={() => void onClearStudyCache?.()} className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold">
                    <Database className="w-4 h-4 text-rose-500" /> 仅清除学习卡缓存
                  </button>
                  <button onClick={onRestoreDefaultCatalog} className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold">
                    <Package className="w-4 h-4 text-indigo-500" /> 恢复默认课程并保留学习记录
                  </button>
                </div>
              </section>

              {/* Preferences */}
              <section className="space-y-4">
                <h3 className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">偏好设置</h3>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">深色模式 (Dark Mode)</span>
                  <button
                    onClick={() => onSettingsChange({ ...settings, darkMode: !settings.darkMode })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settings.darkMode ? 'bg-indigo-500' : 'bg-slate-300 dark:bg-slate-700'}`}
                  >
                    <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${settings.darkMode ? 'translate-x-5' : 'translate-x-1'}`} />
                  </button>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">默认每天学习时长 (小时)</label>
                  <input
                    type="number"
                    min="1" max="16"
                    value={settings.defaultStudyHours}
                    onChange={(e) => onSettingsChange({ ...settings, defaultStudyHours: parseInt(e.target.value) || 4 })}
                    className="w-full text-sm p-3 border border-slate-200 dark:border-slate-700 rounded-[14px] bg-slate-50 dark:bg-black/20 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">目标岗位方向</label>
                  <input
                    type="text"
                    value={settings.targetRole}
                    onChange={(e) => onSettingsChange({ ...settings, targetRole: e.target.value })}
                    className="w-full text-sm p-3 border border-slate-200 dark:border-slate-700 rounded-[14px] bg-slate-50 dark:bg-black/20 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-500 transition-colors"
                  />
                </div>
              </section>

              {/* Data Backup */}
              <section className="space-y-3">
                <h3 className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">数据管理</h3>
                <div className="flex gap-3">
                  <button onClick={onExport} className="flex-1 flex items-center justify-center gap-1.5 p-3 bg-indigo-50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 text-indigo-700 dark:text-indigo-400 rounded-[14px] text-sm font-semibold transition-colors">
                    <Download className="w-4 h-4" /> 备份数据
                  </button>
                  <button onClick={onImportClick} className="flex-1 flex items-center justify-center gap-1.5 p-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-[14px] text-sm font-semibold transition-colors">
                    <Upload className="w-4 h-4" /> 恢复数据
                  </button>
                </div>
              </section>

              {/* Obsidian Vault Connection */}
              {onConnectVault && (
                <section className="space-y-3">
                  <h3 className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <FolderOpen className="w-3.5 h-3.5" />
                    Obsidian Vault 连接
                  </h3>
                  <div className={`p-3.5 rounded-[16px] border space-y-3 ${
                    vaultConnected
                      ? "bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-800/30"
                      : "bg-slate-50/50 dark:bg-slate-800/30 border-slate-100 dark:border-slate-700/50"
                  }`}>
                    {vaultConnected ? (
                      <>
                        <div className="flex items-center gap-3">
                          <FolderOpen className="w-8 h-8 text-emerald-500 shrink-0" />
                          <div className="space-y-1">
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                              已连接: {vaultName || "Obsidian Vault"}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {vaultLastSync
                                ? `上次同步: ${new Date(vaultLastSync).toLocaleString("zh-CN")}`
                                : "已连接，可直接写入笔记"}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={async () => {
                              setConnectingVault(true);
                              await onDisconnectVault?.();
                              setConnectingVault(false);
                            }}
                            disabled={connectingVault}
                            className="flex-1 flex items-center justify-center gap-1.5 p-2.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-900/20 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-400 rounded-xl text-xs font-semibold transition-colors border border-rose-100 dark:border-rose-800/30"
                          >
                            <Unlink className="w-3.5 h-3.5" />
                            断开 Vault
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-start gap-3">
                          <Link className="w-8 h-8 text-purple-500 dark:text-purple-400 shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                              连接本地 Obsidian Vault
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                              授权后可直接将笔记写入本地 Obsidian 文件夹，无需手动下载和移动文件。
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={async () => {
                            setConnectingVault(true);
                            await onConnectVault?.();
                            setConnectingVault(false);
                          }}
                          disabled={connectingVault}
                          className="w-full flex items-center justify-center gap-2 p-3 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white rounded-[14px] text-sm font-semibold transition-colors shadow-sm"
                        >
                          {connectingVault ? (
                            <>
                              <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                              </svg>
                              <span>正在连接...</span>
                            </>
                          ) : (
                            <>
                              <FolderOpen className="w-4 h-4" />
                              <span>连接 Obsidian Vault</span>
                            </>
                          )}
                        </button>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 text-center">
                          使用 Chrome/Edge 浏览器，选择你的 Obsidian Vault 根目录即可。
                          应用仅会在导出时写入笔记文件，不会读取或修改其他内容。
                        </p>
                      </>
                    )}
                  </div>
                </section>
              )}

              {/* Obsidian Vault Export */}
              {onExportVault && (
                <section className="space-y-3">
                  <h3 className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5" />
                    Obsidian Vault 导出
                  </h3>
                  <div className="p-3.5 rounded-[16px] bg-purple-50/50 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-800/30 space-y-3">
                    <div className="flex items-start gap-3">
                      <FolderArchive className="w-8 h-8 text-purple-500 dark:text-purple-400 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                          Grandmaster LLM Vault
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          {vaultConnected
                            ? "将所有标记为「可沉淀」的笔记直接写入已连接的 Obsidian Vault，自动创建子目录。"
                            : "将所有标记为「可沉淀到 Obsidian」的笔记导出为 ZIP 压缩包，包含完整的 Vault 目录结构和 YAML Frontmatter。解压后用 Obsidian 直接打开即可。"}
                        </p>
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                          当前可导出笔记数：<span className="font-bold text-purple-600 dark:text-purple-400">{vaultExportCount}</span> 篇
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={async () => {
                        setExportingVault(true);
                        try {
                          await onExportVault();
                        } finally {
                          setExportingVault(false);
                        }
                      }}
                      disabled={exportingVault}
                      className="w-full flex items-center justify-center gap-2 p-3 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white rounded-[14px] text-sm font-semibold transition-colors shadow-sm"
                    >
                      {exportingVault ? (
                        <>
                          <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          <span>正在打包 Vault...</span>
                        </>
                      ) : vaultConnected ? (
                        <>
                          <FolderOpen className="w-4 h-4" />
                          <span>同步到 {vaultName || "Vault"}</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-4 h-4" />
                          <span>导出 Obsidian Vault (ZIP)</span>
                        </>
                      )}
                    </button>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 text-center">
                      {vaultConnected
                        ? `提示：只有状态为「可沉淀到 Obsidian」或「已导出」的笔记会被写入。文件将直接创建在 ${vaultName || "Vault"} 的对应子目录中。`
                        : "提示：只有状态为「可沉淀到 Obsidian」或「已导出」的笔记会被导出。AI 草稿、未审查等内容不会自动导出。"}
                    </p>
                  </div>
                </section>
              )}

              {/* Danger Zone */}
              <section className="space-y-3 pt-4 border-t border-red-100 dark:border-red-900/30">
                <h3 className="text-[11px] font-bold text-red-500 uppercase tracking-wider">危险操作区</h3>
                <button
                  onClick={() => {
                    if (window.confirm("确定要清空所有数据吗？此操作不可逆！(建议先备份)")) {
                      onClearData();
                      onClose();
                    }
                  }}
                  className="w-full flex items-center justify-center gap-2 p-3 bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/40 text-red-600 rounded-[14px] text-sm font-bold transition-colors"
                >
                  <AlertTriangle className="w-4 h-4" />
                  一键清空所有数据
                </button>
              </section>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
