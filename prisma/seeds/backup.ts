import { Pool } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'
import { writeFileSync, mkdirSync } from 'fs'
import { join } from 'path'
import 'dotenv/config'

const connectionString = process.env.DATABASE_URL
if (!connectionString) throw new Error('DATABASE_URL environment variable is not set')

const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log('📦 Starting full database backup...\n')

  const [
    userTypes,
    legalTypes,
    propertyTypes,
    sections,
    services,
    questionCategories,
    locations,
    reviewStatuses,
    documentTypes,
    questionTypes,
    companyHolidays,
    appointmentTimeSlots,
    appointmentTypes,
    appointmentTypeTimeSlots,
    questions,
    questionSubQuestions,
    questionServices,
    multipleChoiceOptions,
    questionPropertyTypes,
    helpResources,
    profiles,
    stratas,
    strataNotes,
    strataProfiles,
    strataSections,
    strataPropertyTypes,
    strataProfileSections,
    strataProfilePropertyTypes,
    propertyTypeRequests,
    activationRequests,
    fileNumbers,
    fileNumberSurveyRequirements,
    fileNumberDocumentRequirements,
    fileNumberDocuments,
    fileNumberDocumentNaStatuses,
    fileNumberDocumentReviews,
    fileNumberDocumentReviewItems,
    fnSurveyQuestions,
    questionResponses,
    appointmentRequests,
    appointmentReviews,
    appointments,
    inspectorAvailableDates,
    inspectorAvailableLocations,
    inAppNotifications,
    profileActivityLogs,
  ] = await Promise.all([
    prisma.userType.findMany(),
    prisma.legalType.findMany(),
    prisma.propertyType.findMany(),
    prisma.section.findMany(),
    prisma.service.findMany(),
    prisma.questionCategory.findMany(),
    prisma.location.findMany(),
    prisma.reviewStatus.findMany(),
    prisma.documentType.findMany(),
    prisma.questionType.findMany(),
    prisma.companyHoliday.findMany(),
    prisma.appointmentTimeSlot.findMany(),
    prisma.appointmentType.findMany(),
    prisma.appointmentTypeTimeSlot.findMany(),
    prisma.question.findMany(),
    prisma.questionSubQuestion.findMany(),
    prisma.questionService.findMany(),
    prisma.multipleChoiceOption.findMany(),
    prisma.questionPropertyType.findMany(),
    prisma.helpResource.findMany(),
    prisma.profile.findMany(),
    prisma.strata.findMany(),
    prisma.strataNotes.findMany(),
    prisma.strataProfile.findMany(),
    prisma.strataSection.findMany(),
    prisma.strataPropertyType.findMany(),
    prisma.strataProfileSection.findMany(),
    prisma.strataProfilePropertyType.findMany(),
    prisma.propertyTypeRequest.findMany(),
    prisma.activationRequest.findMany(),
    prisma.fileNumber.findMany(),
    prisma.fileNumberSurveyRequirement.findMany(),
    prisma.fileNumberDocumentRequirement.findMany(),
    prisma.fileNumberDocument.findMany(),
    prisma.fileNumberDocumentNaStatus.findMany(),
    prisma.fileNumberDocumentReview.findMany(),
    prisma.fileNumberDocumentReviewItem.findMany(),
    prisma.fnSurveyQuestion.findMany(),
    prisma.questionResponse.findMany(),
    prisma.appointmentRequest.findMany(),
    prisma.appointmentReview.findMany(),
    prisma.appointment.findMany(),
    prisma.inspectorAvailableDate.findMany(),
    prisma.inspectorAvailableLocation.findMany(),
    prisma.inAppNotification.findMany(),
    prisma.profileActivityLog.findMany(),
  ])

  const backup = {
    generatedAt: new Date().toISOString(),
    tables: {
      userTypes,
      legalTypes,
      propertyTypes,
      sections,
      services,
      questionCategories,
      locations,
      reviewStatuses,
      documentTypes,
      questionTypes,
      companyHolidays,
      appointmentTimeSlots,
      appointmentTypes,
      appointmentTypeTimeSlots,
      questions,
      questionSubQuestions,
      questionServices,
      multipleChoiceOptions,
      questionPropertyTypes,
      helpResources,
      profiles,
      stratas,
      strataNotes,
      strataProfiles,
      strataSections,
      strataPropertyTypes,
      strataProfileSections,
      strataProfilePropertyTypes,
      propertyTypeRequests,
      activationRequests,
      fileNumbers,
      fileNumberSurveyRequirements,
      fileNumberDocumentRequirements,
      fileNumberDocuments,
      fileNumberDocumentNaStatuses,
      fileNumberDocumentReviews,
      fileNumberDocumentReviewItems,
      fnSurveyQuestions,
      questionResponses,
      appointmentRequests,
      appointmentReviews,
      appointments,
      inspectorAvailableDates,
      inspectorAvailableLocations,
      inAppNotifications,
      profileActivityLogs,
    },
  }

  const backupsDir = join(__dirname, 'backups')
  mkdirSync(backupsDir, { recursive: true })

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
  const filePath = join(backupsDir, `backup-${timestamp}.json`)

  writeFileSync(filePath, JSON.stringify(backup, null, 2))

  const tableEntries = Object.entries(backup.tables)
  const totalRows = tableEntries.reduce((sum, [, rows]) => sum + (rows as unknown[]).length, 0)

  console.log(`✅ Backup complete!`)
  console.log(`   File: ${filePath}`)
  console.log(`   Tables: ${tableEntries.length}`)
  console.log(`   Total rows: ${totalRows}`)
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(async () => { await prisma.$disconnect(); await pool.end() })
