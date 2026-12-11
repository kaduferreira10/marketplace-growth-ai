-- CreateIndex
CREATE UNIQUE INDEX "Task_journeyId_templateTaskKey_key" ON "Task"("journeyId", "templateTaskKey");
