import mongoose from "mongoose";
import dotenv from "dotenv";
import Tree from "./models/Tree.js";
import User from "./models/User.js";

dotenv.config();

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(
      process.env.MONGO_URI || "mongodb://localhost:27017/treeorbit"
    );

    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

const seedTrees = async () => {
  try {

    await Tree.deleteMany();

    const officer = await User.findOne();

    if (!officer) {
      console.log("No users found. Please create a user first.");
      process.exit();
    }

    const trees = [
      {
        species: "Neem Tree",
        plantationDate: new Date("2024-01-10"),
        locationCoords: {
          latitude: 20.5937,
          longitude: 78.9629
        },
        locationType: "roadside",
        status: "Healthy",
        qrCodeId: "1023",
        photoUrl:
          "https://images.unsplash.com/photo-1501004318641-b39e6451bec6",
        plantedBy: officer._id
      },

      {
        species: "Banyan Tree",
        plantationDate: new Date("2023-11-22"),
        locationCoords: {
          latitude: 20.6001,
          longitude: 78.9702
        },
        locationType: "government land",
        status: "Needs Water",
        qrCodeId: "2044",
        photoUrl:
          "https://images.unsplash.com/photo-1542273917363-3b1817f69a56",
        plantedBy: officer._id
      },

      {
        species: "Mango Tree",
        plantationDate: new Date("2023-09-15"),
        locationCoords: {
          latitude: 20.5855,
          longitude: 78.9503
        },
        locationType: "private",
        status: "Damaged",
        qrCodeId: "3055",
        photoUrl:
          "https://images.unsplash.com/photo-1524594227088-8b1c7a7a0f5a",
        plantedBy: officer._id
      },

      {
        species: "Peepal Tree",
        plantationDate: new Date("2024-02-02"),
        locationCoords: {
          latitude: 20.5900,
          longitude: 78.9550
        },
        locationType: "forest",
        status: "Healthy",
        qrCodeId: "4099",
        photoUrl:
          "https://images.unsplash.com/photo-1502082553048-f009c37129b9",
        plantedBy: officer._id
      }
    ];

    await Tree.insertMany(trees);

    console.log("Sample Trees Inserted Successfully ðŸŒ³");

    process.exit();

  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

connectDB().then(seedTrees);
