export type AiGatewayOptions = { gateway?: { id: string } };

export function aiGatewayOptions(gatewayId: string | undefined): AiGatewayOptions | undefined {
  return gatewayId === undefined ? undefined : { gateway: { id: gatewayId } };
}
