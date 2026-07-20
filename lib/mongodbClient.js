import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const options = {};

let client;
let clientPromise;

if (uri) {
    if (process.env.NODE_ENV === "development") {
        // Preserve the client across HMR reloads in dev
        if (!global._mongoClientPromise) {
            client = new MongoClient(uri, options);
            global._mongoClientPromise = client.connect();
        }
        clientPromise = global._mongoClientPromise;
    } else {
        client = new MongoClient(uri, options);
        clientPromise = client.connect();
    }
} else {
    clientPromise = Promise.reject(new Error("Please add your MONGODB_URI to .env"));
}

export default clientPromise;
