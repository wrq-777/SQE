-- CreateEnum
CREATE TYPE "ExceptionStatus" AS ENUM ('pending', 'in_progress', 'concession', 'closed');

-- CreateEnum
CREATE TYPE "CpStatus" AS ENUM ('V', 'O', 'R');

-- CreateTable
CREATE TABLE "setting" (
    "id" SERIAL NOT NULL,
    "key" VARCHAR(64) NOT NULL,
    "value" TEXT NOT NULL,

    CONSTRAINT "setting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "supplier" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "status" VARCHAR(32) NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "supplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quality_exception" (
    "id" SERIAL NOT NULL,
    "supplier_id" INTEGER NOT NULL,
    "part_name" VARCHAR(128) NOT NULL,
    "part_code" VARCHAR(64) NOT NULL,
    "status" "ExceptionStatus" NOT NULL DEFAULT 'pending',
    "responsible_sqe" VARCHAR(64),
    "measure_item" VARCHAR(256),
    "tolerance" VARCHAR(128),
    "four_pieces_range" DECIMAL(10,4),
    "four_pieces_avg" DECIMAL(10,4),
    "root_cause" TEXT,
    "solution" TEXT,
    "lesson_learned" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "quality_exception_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "process_inspection" (
    "id" SERIAL NOT NULL,
    "supplier_id" INTEGER NOT NULL,
    "part_name" VARCHAR(128) NOT NULL,
    "inspection_date" TIMESTAMP(3) NOT NULL,
    "project_phase" VARCHAR(64) NOT NULL,
    "green_rate" DECIMAL(5,2),
    "red_rate" DECIMAL(5,2),
    "file_name" VARCHAR(256),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "process_inspection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "process_measurement" (
    "id" SERIAL NOT NULL,
    "inspection_id" INTEGER NOT NULL,
    "measurement_code" VARCHAR(64) NOT NULL,
    "target_value" DECIMAL(10,4),
    "icm_d" DECIMAL(10,4),
    "icm_c" DECIMAL(10,4),
    "icm_g" DECIMAL(10,4),
    "cp_status" "CpStatus",
    "iqv_total_g" DECIMAL(10,4),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "process_measurement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "setting_key_key" ON "setting"("key");

-- CreateIndex
CREATE UNIQUE INDEX "supplier_code_key" ON "supplier"("code");

-- AddForeignKey
ALTER TABLE "quality_exception" ADD CONSTRAINT "quality_exception_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "process_inspection" ADD CONSTRAINT "process_inspection_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "process_measurement" ADD CONSTRAINT "process_measurement_inspection_id_fkey" FOREIGN KEY ("inspection_id") REFERENCES "process_inspection"("id") ON DELETE CASCADE ON UPDATE CASCADE;
