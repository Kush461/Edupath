import dns from "node:dns";
import { MongoClient, type Db } from "mongodb";
import { getAdmissionCycle, getDefaultCoursesText } from "./institutes";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

const g = globalThis as unknown as {
  mongo?: Promise<MongoClient>;
  migrated?: Promise<void>;
};

async function runBootstrap(db: Db) {
  // Backfill existing students & faculty without an institute to NIT Jamshedpur
  await db.collection("users").updateMany(
    { $or: [{ institute: { $exists: false } }, { institute: "" }] },
    { $set: { institute: "NIT Jamshedpur" } }
  );

  await db.collection("users").updateMany(
    { role: "student", enrolled: { $exists: false }, attendance: { $type: "number" } },
    { $set: { enrolled: true } }
  );

  const cycle = getAdmissionCycle();
  const settings = db.collection("settings");
  const nitDoc = await settings.findOne({ key: "admission", institute: "NIT Jamshedpur" });

  const defaultCourses = getDefaultCoursesText("NIT Jamshedpur");
  const defaultInfo =
    `National Institute of Technology (NIT) Jamshedpur. ${cycle.datesSummary}. ` +
    "Past-year JoSAA 2025 Round 6 (General/OS) closing ranks: B.Tech CSE 8,902 (4 yrs), ECE 12,868 (4 yrs), ME ~26,500 (4 yrs); NIMCET 2025 MCA closing rank 444 (2 yrs). " +
    "B.Tech fee Rs 1,25,000/yr, MCA Rs 95,000/yr, M.Tech Rs 85,000/yr. Hostel & mess Rs 58,000/yr. " +
    "Documents needed: 10th & 12th mark sheets (75% board rule for JoSAA), JEE Main / NIMCET / GATE scorecard, Govt ID proof, Transfer Certificate, and 2 passport photos.";

  if (!nitDoc) {
    await settings.insertOne({
      key: "admission",
      institute: "NIT Jamshedpur",
      location: "Adityapur, Jamshedpur, Jharkhand · Institute of National Importance",
      cycle: cycle.cycleLabel,
      dates: cycle.datesSummary,
      responseWindowDays: 7,
      info: defaultInfo,
      courses: defaultCourses,
    });
  } else if (
    String(nitDoc.dates ?? "").includes("1 May") ||
    String(nitDoc.cycle ?? "").includes("2026–27") ||
    !String(nitDoc.courses ?? "").includes("JEE Main Rank") ||
    !String(nitDoc.courses ?? "").includes("Metallurgy")
  ) {
    await settings.updateOne(
      { _id: nitDoc._id },
      {
        $set: {
          cycle: cycle.cycleLabel,
          dates: cycle.datesSummary,
          info: defaultInfo,
          courses: defaultCourses,
        },
      }
    );
  }
}

export async function getDb() {
  g.mongo ??= new MongoClient(process.env.MONGODB_URI!).connect();
  const db = (await g.mongo).db("edupath");
  g.migrated ??= runBootstrap(db).catch((err) => {
    console.error("Bootstrap migration error:", err);
    g.migrated = undefined;
  });
  await g.migrated;
  return db;
}
