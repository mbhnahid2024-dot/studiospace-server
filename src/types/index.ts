import type { Db, MongoClient } from "mongodb";

export interface DatabaseConnection {
  client: MongoClient;
  db: Db;
}
