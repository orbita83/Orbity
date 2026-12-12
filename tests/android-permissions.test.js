const { describe, expect, test } = require("@jest/globals");
const { AndroidConfig } = require("expo/config-plugins");
const { expo } = require("../app.json");

const UNUSED_PERMISSIONS = [
  "android.permission.SYSTEM_ALERT_WINDOW",
  "android.permission.READ_EXTERNAL_STORAGE",
  "android.permission.WRITE_EXTERNAL_STORAGE",
];

describe("Permissões do Android", () => {
  test("remove do manifesto as permissões sem uso, mesmo se vierem do template ou de bibliotecas (#430)", () => {
    const manifest = {
      manifest: {
        "uses-permission": [
          { $: { "android:name": "android.permission.INTERNET" } },
          ...UNUSED_PERMISSIONS.map((name) => ({ $: { "android:name": name } })),
        ],
      },
    };

    const result = AndroidConfig.Permissions.addBlockedPermissions(
      manifest,
      expo.android.blockedPermissions,
    );

    expect(result.manifest["uses-permission"]).toEqual([
      { $: { "android:name": "android.permission.INTERNET" } },
      ...UNUSED_PERMISSIONS.map((name) => ({
        $: { "android:name": name, "tools:node": "remove" },
      })),
    ]);
  });
});
