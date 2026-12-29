const eslintConfig = [
  {
    ignores: [
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      "backup_restore_temp/**",
      "test_fixed/**",
      "test_unzip/**",
      "scripts/**",
      "*.zip",
    ],
  },
  {
    files: ["**/*.js", "**/*.jsx"],
    rules: {
      "no-unused-vars": "warn",
    },
  },
];

export default eslintConfig;
