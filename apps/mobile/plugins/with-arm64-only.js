const { withGradleProperties } = require("expo/config-plugins");

module.exports = function withArm64Only(config) {
  return withGradleProperties(config, (config) => {
    const existing = config.modResults.find(
      (prop) => prop.type === "property" && prop.key === "reactNativeArchitectures",
    );

    if (existing) {
      existing.value = "arm64-v8a";
    } else {
      config.modResults.push({
        type: "property",
        key: "reactNativeArchitectures",
        value: "arm64-v8a",
      });
    }

    return config;
  });
};
