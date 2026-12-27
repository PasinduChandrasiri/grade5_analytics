/**
 * Universal dataset generator and templates for Educational Evaluation
 * Expected Headers: Student_ID,Marks_Percentage,School_Name,Zone_Name,Grade,Class,Subject,Class_Category
 */

export const SAMPLE_CSV_DATA = `Student_ID,Marks_Percentage,School_Name,Zone_Name,Grade,Class,Subject,Class_Category
STD-101,94.5,St. Peter High School,Central Zone,Grade 10,Class A,Mathematics,O/L Classes
STD-101,88.0,St. Peter High School,Central Zone,Grade 10,Class A,Science,O/L Classes
STD-101,79.5,St. Peter High School,Central Zone,Grade 10,Class A,Health,O/L Classes
STD-102,88.0,St. Peter High School,Central Zone,Grade 10,Class A,Mathematics,O/L Classes
STD-102,64.0,St. Peter High School,Central Zone,Grade 10,Class A,Science,O/L Classes
STD-103,76.5,St. Peter High School,Central Zone,Grade 10,Class B,Mathematics,O/L Classes
STD-104,82.0,St. Peter High School,Central Zone,Grade 10,Class B,Science,O/L Classes
STD-105,65.0,St. Peter High School,Central Zone,Grade 9,Class A,Science,O/L Classes
STD-105,58.5,St. Peter High School,Central Zone,Grade 9,Class A,Mathematics,O/L Classes
STD-106,59.0,St. Peter High School,Central Zone,Grade 9,Class A,Mathematics,O/L Classes
STD-107,43.5,St. Peter High School,Central Zone,Grade 9,Class B,Health,O/L Classes
STD-108,34.0,St. Peter High School,Central Zone,Grade 9,Class B,Health,O/L Classes
STD-109,18.5,St. Peter High School,Central Zone,Grade 10,Class A,Health,O/L Classes
Amashi,86.0,St. Peter High School,Central Zone,Grade 11,Class A,Mathematics,O/L Classes
Amashi,74.5,St. Peter High School,Central Zone,Grade 11,Class A,Science,O/L Classes
STD-201,91.0,St. Peter High School,Central Zone,Grade 12,Class A,Physics,A/L Classes
STD-201,84.0,St. Peter High School,Central Zone,Grade 12,Class A,Chemistry,A/L Classes
STD-201,78.0,St. Peter High School,Central Zone,Grade 12,Class A,Combined Mathematics,A/L Classes
STD-202,69.5,St. Peter High School,Central Zone,Grade 13,Class B,Biology,A/L Classes
STD-111,72.0,Apex Science Academy,Central Zone,Grade 10,Class A,Science,O/L Classes
STD-111,68.5,Apex Science Academy,Central Zone,Grade 10,Class A,Mathematics,O/L Classes
STD-112,85.0,Apex Science Academy,Central Zone,Grade 10,Class B,Mathematics,O/L Classes
STD-113,48.0,Apex Science Academy,Central Zone,Grade 10,Class B,Science,O/L Classes
STD-114,54.5,Apex Science Academy,Central Zone,Grade 9,Class A,Health,O/L Classes
STD-115,39.0,Apex Science Academy,Central Zone,Grade 9,Class A,Health,O/L Classes
STD-116,28.0,Apex Science Academy,Central Zone,Grade 9,Class B,Mathematics,O/L Classes
STD-117,63.0,Apex Science Academy,Central Zone,Grade 9,Class B,Science,O/L Classes
STD-118,92.0,Apex Science Academy,Central Zone,Grade 11,Class A,Mathematics,O/L Classes
STD-211,89.5,Apex Science Academy,Central Zone,Grade 12,Class A,Physics,A/L Classes
STD-211,77.0,Apex Science Academy,Central Zone,Grade 12,Class A,Chemistry,A/L Classes
STD-212,62.5,Apex Science Academy,Central Zone,Grade 13,Class B,Biology,A/L Classes
STD-212,55.0,Apex Science Academy,Central Zone,Grade 13,Class B,Chemistry,A/L Classes
STD-213,44.0,Apex Science Academy,Central Zone,Grade 12,Class B,Combined Mathematics,A/L Classes
Amashi,61.5,Oakridge Model School,North Zone,Grade 10,Class B,Mathematics,O/L Classes
Amashi,53.0,Oakridge Model School,North Zone,Grade 10,Class B,Science,O/L Classes
STD-121,52.0,Oakridge Model School,North Zone,Grade 10,Class A,Mathematics,O/L Classes
STD-121,44.0,Oakridge Model School,North Zone,Grade 10,Class A,Science,O/L Classes
STD-122,38.5,Oakridge Model School,North Zone,Grade 10,Class B,Science,O/L Classes
STD-123,25.0,Oakridge Model School,North Zone,Grade 9,Class A,Mathematics,O/L Classes
STD-124,14.0,Oakridge Model School,North Zone,Grade 9,Class A,Health,O/L Classes
STD-125,67.0,Oakridge Model School,North Zone,Grade 9,Class B,Health,O/L Classes
STD-126,71.5,Oakridge Model School,North Zone,Grade 9,Class B,Mathematics,O/L Classes
STD-127,83.0,Oakridge Model School,North Zone,Grade 10,Class A,Health,O/L Classes
STD-128,49.0,Oakridge Model School,North Zone,Grade 10,Class B,Science,O/L Classes
STD-129,56.0,Oakridge Model School,North Zone,Grade 10,Class B,Health,O/L Classes
STD-221,74.0,Oakridge Model School,North Zone,Grade 12,Class A,Physics,A/L Classes
STD-221,81.5,Oakridge Model School,North Zone,Grade 12,Class A,Combined Mathematics,A/L Classes
STD-222,36.0,Oakridge Model School,North Zone,Grade 13,Class B,Chemistry,A/L Classes
STD-223,19.0,Oakridge Model School,North Zone,Grade 13,Class B,Biology,A/L Classes`;

export const TEMPLATE_CSV_CONTENT = `Student_ID,Marks_Percentage,School_Name,Zone_Name,Grade,Class,Subject,Class_Category
STD-001,88,Central High School,Central Zone,Grade 10,Class A,Mathematics,O/L Classes
STD-001,79,Central High School,Central Zone,Grade 10,Class A,Science,O/L Classes
STD-002,74,Central High School,Central Zone,Grade 11,Class A,Health,O/L Classes
STD-003,59,Central High School,Central Zone,Grade 12,Class B,Physics,A/L Classes
STD-003,66,Central High School,Central Zone,Grade 12,Class B,Chemistry,A/L Classes
STD-004,38,Central High School,Central Zone,Grade 13,Class A,Combined Mathematics,A/L Classes
STD-005,19,Central High School,Central Zone,Grade 10,Class B,Science,O/L Classes`;

/**
 * Trigger file download for CSV content.
 */
export function downloadCsvFile(content, filename = "School_Comparison_Report.csv") {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
