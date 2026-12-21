import { createDynamoResultsStore } from './dynamo.mjs';
import { isJson, jsonResponse, MAX_REQUEST_BYTES, recordResult } from './results.mjs';

import { createCloudArena } from './cloud-arena.mjs';
import { arenaStore } from './arena-store.mjs';

export function createLambdaHandler(store, arena) {
  return async (event) => {
    const method = event.requestContext?.http?.method;
    let response;
    if (event.rawPath === '/health' && method === 'GET') {
      response = jsonResponse(200, { ok: true });
    } else if (event.rawPath !== '/api/results' && !(arena && event.rawPath === '/api/arena')) {
      response = jsonResponse(404, { error: 'Route not found.' });
    } else if (method !== 'POST') {
      response = jsonResponse(405, { error: 'Method not allowed.' }, { allow: 'POST' });
    } else if (!isJson(event.headers?.['content-type'])) {
      response = jsonResponse(415, { error: 'Expected application/json.' });
    } else {
      try {
        const body = decodeBody(event.body ?? '', event.isBase64Encoded);
        response = body === null
          ? jsonResponse(413, { error: 'Request body is too large.' })
          : event.rawPath === '/api/arena'
            ? await arena(body, {...event.headers,cookie:event.cookies?.join('; ') ?? event.headers.cookie})
            : await recordResult(body, store);
      } catch (error) {
        console.error('Game request failed', error.name);
        response = jsonResponse(500, { error: 'The request could not be completed.' });
      }
    }
    // HTTP API v2 expects response cookies outside the header map.
    const {'set-cookie':session,...headers} = response.headers;
    return {statusCode:response.status,headers,body:response.body,...(session ? {cookies:[session]} : {})};
  };
}

function decodeBody(body, isBase64) {
  if (isBase64) {
    if (body.length > Math.ceil(MAX_REQUEST_BYTES / 3) * 4) return null;
    const decoded = Buffer.from(body, 'base64');
    return decoded.length > MAX_REQUEST_BYTES ? null : decoded.toString('utf8');
  }
  return Buffer.byteLength(body) > MAX_REQUEST_BYTES ? null : body;
}

let dynamoStore, arenaHandler;
export const handler = createLambdaHandler({
  async saveBest(result) {
    dynamoStore ??= import('@aws-sdk/client-dynamodb').then(({ DynamoDBClient, UpdateItemCommand }) => (
      createDynamoResultsStore({
        client: new DynamoDBClient({}),
        UpdateItemCommand,
        tableName: process.env.RESULTS_TABLE_NAME,
      })
    ));
    return (await dynamoStore).saveBest(result);
  },
}, async (body,headers) => {
  arenaHandler ??= import('@aws-sdk/client-dynamodb').then(sdk =>
    createCloudArena(arenaStore(new sdk.DynamoDBClient({}),sdk,process.env.ARENA_TABLE_NAME)));
  return (await arenaHandler)(body,headers);
});
