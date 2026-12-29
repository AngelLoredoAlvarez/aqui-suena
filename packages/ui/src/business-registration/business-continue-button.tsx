import { AuthSubmitButton } from "@aqui-suena/ui/auth/auth-submit-button";

export function BusinessContinueButton({
  testID = "business-continue",
  label,
  onPress,
}: {
  testID?: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <AuthSubmitButton
      testID={testID}
      label={label}
      loadingLabel={label}
      loading={false}
      onPress={onPress}
    />
  );
}
