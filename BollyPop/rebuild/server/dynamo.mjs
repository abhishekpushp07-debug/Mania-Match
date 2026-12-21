export function createDynamoResultsStore({ client, UpdateItemCommand, tableName }) {
  return {
    async saveBest({ player, mode, number, score, stars }) {
      const command = new UpdateItemCommand({
        TableName: tableName,
        Key: { player: { S: player }, level: { S: `${mode}#${number}` } },
        UpdateExpression: 'SET #score = :score, #stars = :stars',
        ConditionExpression: 'attribute_not_exists(#score) OR #score < :score OR (#score = :score AND #stars < :stars)',
        ExpressionAttributeNames: { '#score': 'score', '#stars': 'stars' },
        ExpressionAttributeValues: { ':score': { N: String(score) }, ':stars': { N: String(stars) } },
        ReturnValuesOnConditionCheckFailure: 'ALL_OLD',
      });
      try {
        await client.send(command);
        return { score, stars, updated: true };
      } catch (error) {
        if (error.name !== 'ConditionalCheckFailedException' || !error.Item?.score || !error.Item?.stars) throw error;
        return { score: Number(error.Item.score.N), stars: Number(error.Item.stars.N), updated: false };
      }
    },
  };
}
