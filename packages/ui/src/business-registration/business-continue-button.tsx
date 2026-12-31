import { AuthSubmitButton } from "@aqui-suena/ui/auth/auth-submit-button";

export function BusinessContinueButton({
  testID = "business-continue",
  label,
  onPress,
  disabled = false,
}: {
  testID?: string;
  label: string;
  onPress?: () => void;
  disabled?: boolean;
}) {
  return (
    <AuthSubmitButton
      testID={testID}
      label={label}
      loadingLabel={label}
      loading={false}
      disabled={disabled}
      onPress={onPress}
    />
  );
}
