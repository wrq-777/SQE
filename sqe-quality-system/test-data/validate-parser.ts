/**
 * 88卡 解析器集成验证脚本
 * 用法: cd sqe-quality-system && npx ts-node -r tsconfig-paths/register test-data/validate-parser.ts
 * 或直接用 npx ts-node --transpile-only test-data/validate-parser.ts (需改 import 路径)
 */

// 绕过路径别名，直接使用相对路径
import * as XLSX from 'xlsx';
import * as path from 'path';
import * as fs from 'fs';

// 直接引入编译后的工具函数（TS 项目在运行时需处理路径别名）
// 此处内联关键逻辑以绕过别名配置问题
import {
  cellToDate,
  cellToStr,
  cellToNum,
  cleanPartName,
} from '../src/lib/excel-utils';

import { parseWorkbookWithEngine1 } from '../src/services/engine1-code-parser';
import { parseWorkbookWithEngine2 } from '../src/services/engine2-llm-parser';

async function main() {
  const testDir = path.resolve(__dirname);
  const files = fs.readdirSync(testDir).filter((f) => /\.(xls|xlsx)$/i.test(f));

  for (const file of files) {
    const filePath = path.join(testDir, file);
    console.log(`\n${'═'.repeat(70)}`);
    console.log(`📄 文件: ${file}`);
    console.log(`${'═'.repeat(70)}`);

    const wb = XLSX.readFile(filePath, { cellDates: false });
    console.log(`Sheet 列表: ${JSON.stringify(wb.SheetNames.map((n) => n.trim()))}`);

    // ── Engine 1 ──
    try {
      const result = await parseWorkbookWithEngine1(wb);
      console.log(`\n✅ Engine 1 解析成功:`);
      console.log(`  封面: projectPhase="${result.cover.projectPhase}"`);
      console.log(`         partName="${result.cover.partName}"`);
      console.log(`         partCode="${result.cover.partCode}"`);
      console.log(`         supplier="${result.cover.supplierName}"`);
      console.log(`         inspectionDate="${result.cover.inspectionDate.toISOString().slice(0, 10)}"`);
      console.log(`  RES 页: ${result.resPages.length} 个`);
      for (const res of result.resPages) {
        console.log(`    ${res.sheetName}: ${res.measurements.length} 条测量, greenRate=${res.greenRate}, redRate=${res.redRate}`);
        // 打印前3条
        if (res.measurements.length > 0) {
          console.log(`      首条: ${JSON.stringify(res.measurements[0])}`);
          if (res.measurements.length > 1) {
            console.log(`      末条: ${JSON.stringify(res.measurements[res.measurements.length - 1])}`);
          }
        }
      }
      console.log(`  SYNTH: ${result.synthPage ? result.synthPage.measurements.length + ' 条' : '无'}`);

      const totalMeas = result.resPages.reduce((s, r) => s + r.measurements.length, 0)
        + (result.synthPage?.measurements.length ?? 0);
      console.log(`  📊 总计测量记录: ${totalMeas} 条`);
    } catch (err) {
      console.error(`❌ Engine 1 失败:`, err);
    }

    // ── Engine 2 ──
    try {
      const result2 = await parseWorkbookWithEngine2(wb);
      console.log(`\n✅ Engine 2 解析完成: ${result2.anomalies.length} 条异常记录`);
      if (result2.anomalies.length > 0) {
        console.log(`  首条异常: ${JSON.stringify(result2.anomalies[0])}`);
      }
    } catch (err) {
      console.error(`❌ Engine 2 失败:`, err);
    }

    // 仅处理第一个文件（快速验证）
    if (files.length > 1) break;
  }
}

main().catch(console.error);
