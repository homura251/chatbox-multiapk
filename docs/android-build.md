# Android 构建

本目录中的 Android 工程基于 Chatbox `v1.20.3` 和 PR [#3650](https://github.com/chatboxai/chatbox/pull/3650) 的 Capacitor 方案恢复。Android 端复用 `src/renderer` 的 React 代码，原生工程只负责提供 Capacitor WebView 和插件。

## 环境要求

- Node.js 22
- pnpm 10
- JDK 21（当前锁定的 Capacitor 7.4.x 插件要求 Java 21；Android Gradle Plugin 8.7 也支持该版本）
- Android SDK，至少安装 API 35、Platform Tools 和对应 Build Tools
- 配置 `ANDROID_HOME` 或 `ANDROID_SDK_ROOT`

首次构建前，在 `android/local.properties` 中配置 SDK 路径（该文件不会提交到 Git）：

```properties
sdk.dir=/path/to/Android/sdk
```

安装依赖并同步 Web 产物：

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm run mobile:sync:android
```

完整 renderer bundle 会处理整个 React 路由树，建议构建机至少有 8 GB 内存；内存过小时 Vite/Rollup 可能在生成 bundle 时 OOM。

`mobile:sync:android` 会使用以下环境变量构建移动端 renderer，然后执行 `npx cap sync android`：

- `CHATBOX_BUILD_TARGET=mobile_app`
- `CHATBOX_BUILD_PLATFORM=android`

## 多 APK 共存

Android 通过 `applicationId` 判断两个 APK 是否为同一个应用。这里使用 product flavor 和 debug build type 为每个可安装版本分配不同的 ID：

| Gradle variant | applicationId | 应用名称 | 用途 |
| --- | --- | --- | --- |
| `communityRelease` | `app.chatboxai.chatbox` | Chatbox CE | 默认社区版 APK |
| `previewRelease` | `app.chatboxai.chatbox.preview` | Chatbox Preview | 预览/测试版 |
| `devRelease` | `app.chatboxai.chatbox.dev` | Chatbox Dev | 开发版 |
| `communityDebug` | `app.chatboxai.chatbox.debug` | Chatbox CE | 社区版调试包 |
| `previewDebug` | `app.chatboxai.chatbox.preview.debug` | Chatbox Preview | 预览版调试包 |
| `devDebug` | `app.chatboxai.chatbox.dev.debug` | Chatbox Dev | 开发版调试包 |

所以 release APK 和 debug APK、preview APK、dev APK 可以同时安装，并且各自拥有独立的数据目录、权限和 WebView 存储。官方 Google Play 包名是 `xyz.chatboxapp.chatbox`，若设备上已安装官方版本，也不会与这些包名冲突。

### 构建可直接安装的调试 APK

```bash
pnpm run mobile:android:assemble
```

等价于：

```bash
pnpm run mobile:sync:android
cd android
./gradlew assembleCommunityDebug
```

一次构建三个可共存的调试 APK：

```bash
pnpm run mobile:android:assemble:all
```

APK 输出目录：

```text
android/app/build/outputs/apk/community/debug/
android/app/build/outputs/apk/preview/debug/
android/app/build/outputs/apk/dev/debug/
```

安装示例：

```bash
adb install -r android/app/build/outputs/apk/community/debug/app-community-debug.apk
adb install -r android/app/build/outputs/apk/preview/debug/app-preview-debug.apk
adb install -r android/app/build/outputs/apk/dev/debug/app-dev-debug.apk
```

### 构建发布 flavor

```bash
pnpm run mobile:android:assemble:release
```

等价于：

```bash
cd android
./gradlew assembleCommunityRelease assemblePreviewRelease assembleDevRelease
```

发布 APK 输出目录：

```text
android/app/build/outputs/apk/community/release/
android/app/build/outputs/apk/preview/release/
android/app/build/outputs/apk/dev/release/
```

未配置 release signing 时，文件名会带 `-unsigned`，不能直接安装；请在 CI 或本地配置签名。实际文件名以 Gradle 输出为准。

## 版本号

`android/app/build.gradle` 会优先读取 `release/app/package.json` 的版本号，例如 `1.20.3`，并生成 Android `versionCode`。如果该文件不存在，则使用 `1.20.3` 作为回退值。不同 flavor 使用不同的 `applicationId`，因此不需要通过提高版本号来实现共存；版本号主要用于同一 flavor 的升级。

## 签名

当前工程没有提交私钥和 release signing 配置。用于分发的 APK 必须在本地或 CI 中配置签名；同一个 flavor 后续升级时必须继续使用同一个签名密钥。不要把 `.jks`、`.keystore` 或密码提交到仓库。

## GitHub Actions CI/CD

仓库包含 `.github/workflows/android.yml`，会在以下情况下自动构建 Android 产物：

- Pull Request：构建三个 Debug APK，用于验证移动端 renderer 和 Android 工程。
- 推送到 `main` 或 `android-v1.20.3-multi-apk`：构建三个 Debug APK。
- 推送 `v*` 标签：构建三个 Release APK 和三个 AAB。
- Actions 页面手动运行：可选择 `debug`、`release` 或 `both`。

构建完成后，在对应 workflow run 的 **Artifacts** 中下载压缩包，里面包含 APK/AAB 和 `android-artifacts.sha256` 校验文件。GitHub-hosted runner 会提供完整 renderer 构建所需的内存；本地低内存机器不需要参与打包。

### 配置 Release 签名

未配置 Secrets 时，CI 仍会生成 Release 产物，但 APK 会带有 `-unsigned`，不能直接安装。要生成可分发、可升级的签名包，在仓库 **Settings → Secrets and variables → Actions** 中配置：

- `ANDROID_KEYSTORE_BASE64`：keystore 的 Base64 内容
- `ANDROID_KEY_ALIAS`：签名 alias
- `ANDROID_KEY_PASSWORD`：alias 密码
- `ANDROID_KEYSTORE_PASSWORD`：keystore 密码

例如：

```bash
base64 -w 0 chatbox-release.jks
```

同一个 flavor 后续发布必须一直使用同一个 keystore 和 alias。私钥只放在 GitHub Actions Secrets 中，不要提交到 Git。Workflow 会从 `ANDROID_KEYSTORE_BASE64` 临时还原 keystore，并通过环境变量传给 Gradle；没有签名 Secrets 时自动回退为 unsigned 构建。

## 注意事项

- `android/capacitor.settings.gradle` 会引用 `node_modules` 中的 Capacitor 插件；依赖安装后再打开 Android Studio。
- `android/capacitor-cordova-android-plugins/`、`android/local.properties` 和 Web 产物由 Capacitor 生成或被 `.gitignore` 忽略。
- 同一个 `applicationId` 的 APK 会被 Android 当作升级包安装，不能实现共存；新增渠道时必须新增 flavor 或 `applicationIdSuffix`。
- 如果需要区分不同后端或 API 环境，除了设置不同包名，还应在对应 flavor 的资源或构建变量中明确配置，避免多个 APK 误连同一环境。
