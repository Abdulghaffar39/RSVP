import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, UpdateCommand, GetCommand, BatchGetCommand } from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({ region: process.env.AWS_REGION || "us-east-1" });
export const dynamo = DynamoDBDocumentClient.from(client);

const TABLE = process.env.VIEWS_TABLE_NAME || "eventrsvp-event-views";

export async function incrementViewCount(eventId: string): Promise<number> {
  const result = await dynamo.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: { eventId },
      UpdateExpression: "ADD viewCount :inc",
      ExpressionAttributeValues: { ":inc": 1 },
      ReturnValues: "UPDATED_NEW",
    })
  );
  return (result.Attributes?.viewCount as number) ?? 0;
}

// View counts are a non-critical enhancement — if DynamoDB is unreachable or the
// table doesn't exist yet (e.g. local dev before `serverless deploy` has provisioned
// it), fall back to 0 rather than failing the whole request.

export async function getViewCount(eventId: string): Promise<number> {
  try {
    const result = await dynamo.send(new GetCommand({ TableName: TABLE, Key: { eventId } }));
    return (result.Item?.viewCount as number) ?? 0;
  } catch (err) {
    console.warn("getViewCount failed, defaulting to 0:", err instanceof Error ? err.message : err);
    return 0;
  }
}

export async function getViewCounts(eventIds: string[]): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const id of eventIds) counts[id] = 0;
  if (eventIds.length === 0) return counts;

  try {
    const result = await dynamo.send(
      new BatchGetCommand({
        RequestItems: {
          [TABLE]: { Keys: eventIds.map((eventId) => ({ eventId })) },
        },
      })
    );
    for (const item of result.Responses?.[TABLE] ?? []) {
      counts[item.eventId as string] = (item.viewCount as number) ?? 0;
    }
  } catch (err) {
    console.warn("getViewCounts failed, defaulting to 0:", err instanceof Error ? err.message : err);
  }
  return counts;
}
