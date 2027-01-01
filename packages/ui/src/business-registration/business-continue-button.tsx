import { AuthSubmitButton } from "@aqui-suena/ui/auth/auth-submit-button";

export function BusinessContinueButton({
  testID = "business-continue",
  label,
  loadingLabel = label,
  loading = false,
  onPress,
  disabled = false,
}: {
  testID?: string;
  label: string;
  loadingLabel?: string;
  loading?: boolean;
  onPress?: () => void;
  disabled?: boolean;
}) {
  return (
    <AuthSubmitButton
      testID={testID}
      label={label}
      loadingLabel={loadingLabel}
      loading={loading}
      disabled={disabled}
      onPress={onPress}
    />
  );
}
