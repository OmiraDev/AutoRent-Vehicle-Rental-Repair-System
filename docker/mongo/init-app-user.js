const username = process.env.MONGO_APP_USERNAME;
const password = process.env.MONGO_APP_PASSWORD;

if (!username || !password) {
    throw new Error("Missing application database credentials");
}

const database = db.getSiblingDB("autorent");

database.createUser({
    user: username,
    pwd: password,
    roles: [
        { role: "readWrite", db: "autorent" }
    ]
});

print("AutoRent application user created");
