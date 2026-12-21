// Strong reads + conditional, all-or-nothing writes to player and room rows.
// The sparse index is only a source of candidates. It never grants a match.
export function arenaStore(client, sdk, TableName) {
  const send = (Command, input) => client.send(new Command(input));
  const key = id => ({id:{S:id}});
  return {
    async candidates(minimum) {
      const {Items} = await send(sdk.QueryCommand, {
        TableName,IndexName:'Waiting',Limit:25,
        KeyConditionExpression:'pool = :pool AND ping >= :cutoff',
        ExpressionAttributeValues:{':pool':{S:'random'},':cutoff':{N:String(minimum)}},
      });
      return Items.map(item=>item.id.S);
    },
    async roster(codes) {
      if (!codes.length) return [];
      let pending = {[TableName]:{Keys:codes.map(key),ConsistentRead:true,ProjectionExpression:'id, seenAt, offer'}};
      const players = [];
      for (let retry=0;retry<3 && pending?.[TableName];retry++) {
        const result = await send(sdk.BatchGetItemCommand,{RequestItems:pending});
        for (const item of result.Responses[TableName] ?? []) {
          players.push({code:item.id.S,seen:Number(item.seenAt.N),sent:item.offer && JSON.parse(item.offer.S)});
        }
        pending = result.UnprocessedKeys;
      }
      if (pending?.[TableName]) throw new Error('Incomplete friend list');
      return players;
    },
    begin() {
      const rows = new Map();
      return {
        async get(id) {
          if (!rows.has(id)) {
            const {Item} = await send(sdk.GetItemCommand,{TableName,Key:key(id),ConsistentRead:true});
            if (!Item) return undefined;
            rows.set(id,{value:JSON.parse(Item.doc.S),before:Item.doc.S,rev:Number(Item.rev.N)});
          }
          return rows.get(id).value;
        },
        create(id,value) {
          rows.set(id,{value,rev:0});
          return value;
        },
        async commit() {
          const TransactItems = [];
          let changed = false;
          for (const [id,{value,rev,before}] of rows) {
            const condition = rev ? {ConditionExpression:'rev = :v',ExpressionAttributeValues:{':v':{N:String(rev)}}}
              : {ConditionExpression:'attribute_not_exists(id)'};
            const doc = JSON.stringify(value);
            if (before === doc) {
              TransactItems.push({ConditionCheck:{TableName,Key:key(id),...condition}});
              continue;
            }
            changed = true;
            const Item = {...key(id),rev:{N:String(rev+1)},doc:{S:doc}};
            if (value.code) {
              Item.seenAt = {N:String(value.seen)};
              if (value.sent) Item.offer = {S:JSON.stringify(value.sent)};
              if (value.search != null) {
                Item.pool = {S:'random'};
                Item.ping = {N:String(value.search)};
              }
            } else Item.purgeAt = {N:String(Math.ceil(value.expires/1000))};
            TransactItems.push({Put:{TableName,Item,...condition}});
          }
          if (!changed) return true;
          try {
            await send(sdk.TransactWriteItemsCommand,{TransactItems});
            return true;
          } catch (error) {
            if (error.name === 'TransactionCanceledException' || error.name === 'TransactionConflictException') return false;
            throw error;
          }
        },
      };
    },
  };
}
