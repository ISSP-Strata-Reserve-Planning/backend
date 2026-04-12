import { Pool } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'
import 'dotenv/config'

const connectionString = process.env.DATABASE_URL
if (!connectionString) throw new Error('DATABASE_URL environment variable is not set')

const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

const KEEPER_NAMES = [
  { firstName: 'Jeremy', lastName: 'Bramwell' },
  { firstName: 'Keith', lastName: 'David' },
  { firstName: 'Thomas', lastName: 'Client' },
  { firstName: 'Robyn', lastName: 'Client' },
  { firstName: 'Robyn', lastName: 'Admin' },
  { firstName: 'Ben', lastName: 'Admin' },
  { firstName: 'Ben', lastName: 'Client' },
]

async function main() {
  console.log('🧹 Starting database reset...\n')

  // Find Corey Park strata
  const coreyParkStratas = await prisma.strata.findMany({
    where: { complexName: { contains: 'Corey Park', mode: 'insensitive' } },
  })
  const keepStrataIds = coreyParkStratas.map((s) => s.strataId)
  console.log(`🏢 Keeping ${coreyParkStratas.length} Corey Park strata(s): IDs [${keepStrataIds.join(', ')}]`)

  // Find keeper profiles
  const keeperProfiles = await prisma.profile.findMany({
    where: {
      OR: KEEPER_NAMES.map((n) => ({ firstName: n.firstName, lastName: n.lastName })),
    },
  })
  const keepProfileIds = keeperProfiles.map((p) => p.id)
  console.log(`👤 Keeping ${keeperProfiles.length} profiles: ${keeperProfiles.map((p) => `${p.firstName} ${p.lastName}`).join(', ')}`)

  if (keepStrataIds.length === 0) {
    console.error('⚠️  No Corey Park strata found! Aborting to be safe.')
    process.exit(1)
  }
  if (keeperProfiles.length === 0) {
    console.error('⚠️  No keeper profiles found! Aborting to be safe.')
    process.exit(1)
  }

  // Find strata profile IDs to keep (keeper profiles linked to Corey Park)
  const keepStrataProfiles = await prisma.strataProfile.findMany({
    where: {
      strataId: { in: keepStrataIds },
      profileId: { in: keepProfileIds },
    },
  })
  const keepStrataProfileIds = keepStrataProfiles.map((sp) => sp.strataProfileId)
  console.log(`🔗 Keeping ${keepStrataProfileIds.length} strata-profile links\n`)

  // --- Phase 1: Delete ALL transactional data (no exceptions) ---

  await prisma.fileNumberDocumentReviewItem.deleteMany({})
  console.log('✓ Cleared file number document review items')

  await prisma.fileNumberDocumentNaStatus.deleteMany({})
  console.log('✓ Cleared document N/A statuses')

  await prisma.fileNumberDocumentReview.deleteMany({})
  console.log('✓ Cleared document reviews')

  await prisma.fileNumberDocument.deleteMany({})
  console.log('✓ Cleared uploaded documents')

  await prisma.fileNumberDocumentRequirement.deleteMany({})
  console.log('✓ Cleared document requirements')

  await prisma.fnSurveyQuestion.deleteMany({})
  console.log('✓ Cleared survey question assignments')

  await prisma.questionResponse.deleteMany({})
  console.log('✓ Cleared survey answers')

  await prisma.appointmentReview.deleteMany({})
  console.log('✓ Cleared appointment reviews')

  await prisma.appointment.deleteMany({})
  console.log('✓ Cleared appointments')

  await prisma.appointmentRequest.deleteMany({})
  console.log('✓ Cleared appointment requests')

  await prisma.fileNumberSurveyRequirement.deleteMany({})
  console.log('✓ Cleared file survey requirements')

  await prisma.inAppNotification.deleteMany({})
  console.log('✓ Cleared notifications')

  await prisma.fileNumber.deleteMany({})
  console.log('✓ Cleared file numbers')

  await prisma.activationRequest.deleteMany({})
  console.log('✓ Cleared activation requests')

  await prisma.propertyTypeRequest.deleteMany({})
  console.log('✓ Cleared property type requests')

  await prisma.profileActivityLog.deleteMany({})
  console.log('✓ Cleared profile activity logs')

  // --- Phase 2: Delete strata-related data, preserving Corey Park ---

  await prisma.strataNotes.deleteMany({
    where: { strataId: { notIn: keepStrataIds } },
  })
  console.log('✓ Cleared strata notes (non-Corey Park)')

  // --- Phase 3: Delete inspector availability for non-keeper profiles ---

  await prisma.inspectorAvailableLocation.deleteMany({
    where: {
      availableDate: { inspectorProfileId: { notIn: keepProfileIds } },
    },
  })
  console.log('✓ Cleared inspector available locations (non-keeper profiles)')

  await prisma.inspectorAvailableDate.deleteMany({
    where: { inspectorProfileId: { notIn: keepProfileIds } },
  })
  console.log('✓ Cleared inspector available dates (non-keeper profiles)')

  // --- Phase 4: Delete strata profile junctions for non-Corey Park ---

  await prisma.strataProfileSection.deleteMany({
    where: { strataProfileId: { notIn: keepStrataProfileIds } },
  })
  console.log('✓ Cleared strata profile sections (non-Corey Park)')

  await prisma.strataProfilePropertyType.deleteMany({
    where: { strataProfileId: { notIn: keepStrataProfileIds } },
  })
  console.log('✓ Cleared strata profile property types (non-Corey Park)')

  await prisma.strataProfile.deleteMany({
    where: { strataProfileId: { notIn: keepStrataProfileIds } },
  })
  console.log('✓ Cleared strata profiles (non-Corey Park)')

  // --- Phase 5: Delete strata junctions for non-Corey Park ---

  await prisma.strataPropertyType.deleteMany({
    where: { strataId: { notIn: keepStrataIds } },
  })
  console.log('✓ Cleared strata property types (non-Corey Park)')

  await prisma.strataSection.deleteMany({
    where: { strataId: { notIn: keepStrataIds } },
  })
  console.log('✓ Cleared strata sections (non-Corey Park)')

  // --- Phase 6: Delete non-Corey Park stratas ---

  await prisma.strata.deleteMany({
    where: { strataId: { notIn: keepStrataIds } },
  })
  console.log('✓ Cleared stratas (non-Corey Park)')

  // --- Phase 7: Delete non-keeper profiles ---

  await prisma.profile.deleteMany({
    where: { id: { notIn: keepProfileIds } },
  })
  console.log('✓ Cleared profiles (non-keeper)')

  console.log('\n✅ Reset complete!')
  console.log('   Retained: Corey Park strata + attachments, keeper profiles, all lookup/question data.')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(async () => { await prisma.$disconnect(); await pool.end() })
