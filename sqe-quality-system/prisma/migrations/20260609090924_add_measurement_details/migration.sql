-- AlterTable
ALTER TABLE "process_measurement" ADD COLUMN     "avg_value" DECIMAL(10,4),
ADD COLUMN     "lower_tol" DECIMAL(10,4),
ADD COLUMN     "range_value" DECIMAL(10,4),
ADD COLUMN     "upper_tol" DECIMAL(10,4),
ADD COLUMN     "value1" DECIMAL(10,4),
ADD COLUMN     "value2" DECIMAL(10,4),
ADD COLUMN     "value3" DECIMAL(10,4),
ADD COLUMN     "value4" DECIMAL(10,4);
