import type { CodingLanguage } from "@/lib/coding-assessment";

export type PracticeDifficulty = "easy" | "medium" | "hard";

export type PracticeTestCase = {
  name: string;
  input: string;
  expected: string;
};

export type PracticeProblem = {
  slug: string;
  number: string;
  title: string;
  summary: string;
  category: string;
  tags: string[];
  difficulty: PracticeDifficulty;
  marks: number;
  estimatedMinutes: number;
  statement: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  timeComplexity: string;
  spaceComplexity: string;
  hint: string;
  testCases: PracticeTestCase[];
  starterCode: Record<CodingLanguage, string>;
};

type InputKind =
  | "array_int"
  | "array_int_target"
  | "string"
  | "single_int"
  | "word_list"
  | "intervals";

type ReturnKind =
  | "int"
  | "int_array"
  | "string"
  | "string_or_none"
  | "string_array"
  | "bool_tf"
  | "bool_yesno"
  | "intervals";

type FunctionSpec = {
  pyName: string;
  jsName: string;
  paramName?: string;
  input: InputKind;
  output: ReturnKind;
};

function snakeToPascal(name: string): string {
  return name
    .split("_")
    .map((part) => (part ? part[0]!.toUpperCase() + part.slice(1) : ""))
    .join("");
}

function defaultPyReturn(output: ReturnKind): string {
  if (output === "int") return "0";
  if (output === "int_array" || output === "string_array" || output === "intervals") return "[]";
  if (output === "string" || output === "string_or_none") return '""';
  return "False";
}

function defaultJsReturn(output: ReturnKind): string {
  if (output === "int") return "0";
  if (output === "int_array" || output === "string_array" || output === "intervals") return "[]";
  if (output === "string" || output === "string_or_none") return '""';
  return "false";
}

function buildPython(spec: FunctionSpec): string {
  const p = spec.paramName ?? (spec.input === "string" ? "s" : spec.input === "single_int" ? "n" : spec.input === "word_list" ? "words" : spec.input === "intervals" ? "intervals" : "nums");
  const params = spec.input === "array_int_target" ? `${p}, target` : p;
  const reader =
    spec.input === "array_int_target"
      ? `n = int(input())\n${p} = list(map(int, input().split()))\ntarget = int(input())\nans = ${spec.pyName}(${p}, target)`
      : spec.input === "array_int"
        ? `n = int(input())\n${p} = list(map(int, input().split()))\nans = ${spec.pyName}(${p})`
        : spec.input === "string"
          ? `${p} = input().strip()\nans = ${spec.pyName}(${p})`
          : spec.input === "single_int"
            ? `${p} = int(input())\nans = ${spec.pyName}(${p})`
            : spec.input === "word_list"
              ? `n = int(input())\n${p} = input().split()\nans = ${spec.pyName}(${p})`
              : `n = int(input())\n${p} = [list(map(int, input().split())) for _ in range(n)]\nans = ${spec.pyName}(${p})`;

  const printer =
    spec.output === "int_array" || spec.output === "string_array"
      ? `print(*ans)`
      : spec.output === "bool_tf"
        ? `print("true" if ans else "false")`
        : spec.output === "bool_yesno"
          ? `print("YES" if ans else "NO")`
          : spec.output === "string_or_none"
            ? `print(ans if ans else "NONE")`
            : spec.output === "intervals"
              ? `for start, end in ans:\n    print(start, end)`
              : `print(ans)`;

  return `def ${spec.pyName}(${params}):\n    # Write your code here\n    return ${defaultPyReturn(spec.output)}\n\n\n# --- Do not edit below (I/O runner) ---\nif __name__ == "__main__":\n    ${reader.replaceAll("\n", "\n    ")}\n    ${printer.replaceAll("\n", "\n    ")}\n`;
}

function buildJs(spec: FunctionSpec, ts: boolean): string {
  const p = spec.paramName ?? (spec.input === "string" ? "s" : spec.input === "single_int" ? "n" : spec.input === "word_list" ? "words" : spec.input === "intervals" ? "intervals" : "nums");
  const tsParamType =
    spec.input === "array_int_target"
      ? `${p}: number[], target: number`
      : spec.input === "array_int"
        ? `${p}: number[]`
        : spec.input === "string"
          ? `${p}: string`
          : spec.input === "single_int"
            ? `${p}: number`
            : spec.input === "word_list"
              ? `${p}: string[]`
              : `${p}: number[][]`;
  const tsRetType =
    spec.output === "int"
      ? "number"
      : spec.output === "int_array"
        ? "number[]"
        : spec.output === "string_array"
          ? "string[]"
          : spec.output === "intervals"
            ? "number[][]"
            : spec.output === "string" || spec.output === "string_or_none"
              ? "string"
              : "boolean";
  const sig = ts
    ? `function ${spec.jsName}(${tsParamType}): ${tsRetType}`
    : `function ${spec.jsName}(${spec.input === "array_int_target" ? `${p}, target` : p})`;

  const reader =
    spec.input === "array_int_target"
      ? `const vals = raw.split(/\\s+/).map(Number);\nconst n = vals[0] ?? 0;\nconst ${p} = vals.slice(1, n + 1);\nconst target = vals[n + 1] ?? 0;\nconst ans = ${spec.jsName}(${p}, target);`
      : spec.input === "array_int"
        ? `const vals = raw.split(/\\s+/).map(Number);\nconst n = vals[0] ?? 0;\nconst ${p} = vals.slice(1, n + 1);\nconst ans = ${spec.jsName}(${p});`
        : spec.input === "string"
          ? `const ans = ${spec.jsName}(raw);`
          : spec.input === "single_int"
            ? `const ans = ${spec.jsName}(Number(raw));`
            : spec.input === "word_list"
              ? `const ${p} = raw.split(/\\s+/).slice(1);\nconst ans = ${spec.jsName}(${p});`
              : `const lines = raw.split(/\\r?\\n/);\nconst n = Number(lines[0] ?? 0);\nconst ${p} = lines.slice(1, n + 1).map((line) => line.trim().split(/\\s+/).map(Number));\nconst ans = ${spec.jsName}(${p});`;

  const printer =
    spec.output === "int_array" || spec.output === "string_array"
      ? `console.log(ans.join(" "));`
      : spec.output === "bool_tf"
        ? `console.log(ans ? "true" : "false");`
        : spec.output === "bool_yesno"
          ? `console.log(ans ? "YES" : "NO");`
          : spec.output === "string_or_none"
            ? `console.log(ans ? ans : "NONE");`
            : spec.output === "intervals"
              ? `console.log(ans.map((pair) => pair[0] + " " + pair[1]).join("\\n"));`
              : `console.log(ans);`;

  return `${sig} {\n    // Write your code here\n    return ${defaultJsReturn(spec.output)};\n}\n\n// --- Do not edit below (I/O runner) ---\nconst fs = require("fs");\nconst raw = fs.readFileSync(0, "utf8").trim();\n${reader}\n${printer}\n`;
}

function buildCpp(spec: FunctionSpec): string {
  const p = spec.paramName ?? (spec.input === "string" ? "s" : spec.input === "single_int" ? "n" : spec.input === "word_list" ? "words" : spec.input === "intervals" ? "intervals" : "nums");
  const params =
    spec.input === "array_int_target"
      ? `vector<int>& ${p}, int target`
      : spec.input === "array_int"
        ? `vector<int>& ${p}`
        : spec.input === "string"
          ? `string ${p}`
          : spec.input === "single_int"
            ? `int ${p}`
            : spec.input === "word_list"
              ? `vector<string>& ${p}`
              : `vector<vector<int>>& ${p}`;
  const retType =
    spec.output === "int"
      ? "int"
      : spec.output === "int_array"
        ? "vector<int>"
        : spec.output === "string_array"
          ? "vector<string>"
          : spec.output === "intervals"
            ? "vector<vector<int>>"
            : spec.output === "string" || spec.output === "string_or_none"
              ? "string"
              : "bool";
  const defRet =
    spec.output === "int"
      ? "0"
      : spec.output === "string" || spec.output === "string_or_none"
        ? '""'
        : spec.output === "bool_tf" || spec.output === "bool_yesno"
          ? "false"
          : "{}";

  const reader =
    spec.input === "array_int_target"
      ? `int n, target;\n    cin >> n;\n    vector<int> ${p}(n);\n    for (int &x : ${p}) cin >> x;\n    cin >> target;\n    auto ans = sol.${spec.jsName}(${p}, target);`
      : spec.input === "array_int"
        ? `int n;\n    cin >> n;\n    vector<int> ${p}(n);\n    for (int &x : ${p}) cin >> x;\n    auto ans = sol.${spec.jsName}(${p});`
        : spec.input === "string"
          ? `string ${p};\n    getline(cin, ${p});\n    auto ans = sol.${spec.jsName}(${p});`
          : spec.input === "single_int"
            ? `int ${p};\n    cin >> ${p};\n    auto ans = sol.${spec.jsName}(${p});`
            : spec.input === "word_list"
              ? `int n;\n    cin >> n;\n    vector<string> ${p}(n);\n    for (string &w : ${p}) cin >> w;\n    auto ans = sol.${spec.jsName}(${p});`
              : `int n;\n    cin >> n;\n    vector<vector<int>> ${p}(n, vector<int>(2));\n    for (int i = 0; i < n; i++) cin >> ${p}[i][0] >> ${p}[i][1];\n    auto ans = sol.${spec.jsName}(${p});`;

  const printer =
    spec.output === "int_array" || spec.output === "string_array"
      ? `for (size_t i = 0; i < ans.size(); i++) {\n        if (i) cout << " ";\n        cout << ans[i];\n    }\n    cout << "\\n";`
      : spec.output === "bool_tf"
        ? `cout << (ans ? "true" : "false") << "\\n";`
        : spec.output === "bool_yesno"
          ? `cout << (ans ? "YES" : "NO") << "\\n";`
          : spec.output === "string_or_none"
            ? `cout << (ans.empty() ? "NONE" : ans) << "\\n";`
            : spec.output === "intervals"
              ? `for (const auto &it : ans) cout << it[0] << " " << it[1] << "\\n";`
              : `cout << ans << "\\n";`;

  return `#include <bits/stdc++.h>\nusing namespace std;\n\nclass Solution {\npublic:\n    ${retType} ${spec.jsName}(${params}) {\n        // Write your code here\n        return ${defRet};\n    }\n};\n\n// --- Do not edit below (I/O runner) ---\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    Solution sol;\n    ${reader}\n    ${printer}\n    return 0;\n}\n`;
}

function buildJava(spec: FunctionSpec): string {
  const p = spec.paramName ?? (spec.input === "string" ? "s" : spec.input === "single_int" ? "n" : spec.input === "word_list" ? "words" : spec.input === "intervals" ? "intervals" : "nums");
  const params =
    spec.input === "array_int_target"
      ? `int[] ${p}, int target`
      : spec.input === "array_int"
        ? `int[] ${p}`
        : spec.input === "string"
          ? `String ${p}`
          : spec.input === "single_int"
            ? `int ${p}`
            : spec.input === "word_list"
              ? `String[] ${p}`
              : `int[][] ${p}`;
  const retType =
    spec.output === "int"
      ? "int"
      : spec.output === "int_array"
        ? "int[]"
        : spec.output === "string_array"
          ? "String[]"
          : spec.output === "intervals"
            ? "int[][]"
            : spec.output === "string" || spec.output === "string_or_none"
              ? "String"
              : "boolean";
  const defRet =
    spec.output === "int"
      ? "0"
      : spec.output === "int_array"
        ? "new int[0]"
        : spec.output === "string_array"
          ? "new String[0]"
          : spec.output === "intervals"
            ? "new int[0][0]"
            : spec.output === "string" || spec.output === "string_or_none"
              ? '""'
              : "false";

  const reader =
    spec.input === "array_int_target"
      ? `int n = sc.nextInt();\n        int[] ${p} = new int[n];\n        for (int i = 0; i < n; i++) ${p}[i] = sc.nextInt();\n        int target = sc.nextInt();\n        ${retType} ans = sol.${spec.jsName}(${p}, target);`
      : spec.input === "array_int"
        ? `int n = sc.nextInt();\n        int[] ${p} = new int[n];\n        for (int i = 0; i < n; i++) ${p}[i] = sc.nextInt();\n        ${retType} ans = sol.${spec.jsName}(${p});`
        : spec.input === "string"
          ? `String ${p} = sc.hasNextLine() ? sc.nextLine() : "";\n        ${retType} ans = sol.${spec.jsName}(${p});`
          : spec.input === "single_int"
            ? `int ${p} = sc.nextInt();\n        ${retType} ans = sol.${spec.jsName}(${p});`
            : spec.input === "word_list"
              ? `int n = sc.nextInt();\n        String[] ${p} = new String[n];\n        for (int i = 0; i < n; i++) ${p}[i] = sc.next();\n        ${retType} ans = sol.${spec.jsName}(${p});`
              : `int n = sc.nextInt();\n        int[][] ${p} = new int[n][2];\n        for (int i = 0; i < n; i++) { ${p}[i][0] = sc.nextInt(); ${p}[i][1] = sc.nextInt(); }\n        ${retType} ans = sol.${spec.jsName}(${p});`;

  const printer =
    spec.output === "int_array"
      ? `StringBuilder sb = new StringBuilder();\n        for (int i = 0; i < ans.length; i++) { if (i > 0) sb.append(' '); sb.append(ans[i]); }\n        System.out.println(sb);`
      : spec.output === "string_array"
        ? `System.out.println(String.join(" ", ans));`
        : spec.output === "bool_tf"
          ? `System.out.println(ans ? "true" : "false");`
          : spec.output === "bool_yesno"
            ? `System.out.println(ans ? "YES" : "NO");`
            : spec.output === "string_or_none"
              ? `System.out.println(ans.isEmpty() ? "NONE" : ans);`
              : spec.output === "intervals"
                ? `for (int[] it : ans) System.out.println(it[0] + " " + it[1]);`
                : `System.out.println(ans);`;

  return `import java.util.*;\n\nclass Solution {\n    public ${retType} ${spec.jsName}(${params}) {\n        // Write your code here\n        return ${defRet};\n    }\n}\n\n// --- Do not edit below (I/O runner) ---\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        Solution sol = new Solution();\n        ${reader}\n        ${printer}\n    }\n}\n`;
}

function buildC(spec: FunctionSpec): string {
  const p = spec.paramName ?? (spec.input === "string" ? "s" : spec.input === "single_int" ? "n" : spec.input === "word_list" ? "words" : spec.input === "intervals" ? "intervals" : "nums");
  const params =
    spec.input === "array_int_target"
      ? `int* ${p}, int n, int target`
      : spec.input === "array_int"
        ? `int* ${p}, int n`
        : spec.input === "string"
          ? `const char* ${p}`
          : spec.input === "single_int"
            ? `int ${p}`
            : spec.input === "word_list"
              ? `char ${p}[][205], int n`
              : `int ${p}[][2], int n`;
  const sig =
    spec.output === "int" || spec.output === "bool_tf" || spec.output === "bool_yesno"
      ? `int ${spec.jsName}(${params})`
      : `void ${spec.jsName}(${params})`;
  const body =
    spec.output === "int" || spec.output === "bool_tf" || spec.output === "bool_yesno"
      ? `    // Write your code here\n    return 0;`
      : `    // Write your code here and print the result`;

  const mainBody =
    spec.input === "array_int_target"
      ? `int n, target, ${p}[100005];\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) scanf("%d", &${p}[i]);\n    scanf("%d", &target);\n    ${spec.output === "int" ? `printf("%d\\n", ${spec.jsName}(${p}, n, target));` : `${spec.jsName}(${p}, n, target);`}`
      : spec.input === "array_int"
        ? `int n, ${p}[100005];\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) scanf("%d", &${p}[i]);\n    ${spec.output === "int" ? `printf("%d\\n", ${spec.jsName}(${p}, n));` : `${spec.jsName}(${p}, n);`}`
        : spec.input === "string"
          ? `char ${p}[100005];\n    if (!fgets(${p}, sizeof(${p}), stdin)) return 0;\n    ${p}[strcspn(${p}, "\\r\\n")] = '\\0';\n    ${spec.output === "int" ? `printf("%d\\n", ${spec.jsName}(${p}));` : spec.output === "bool_tf" ? `printf("%s\\n", ${spec.jsName}(${p}) ? "true" : "false");` : `printf("%s\\n", ${spec.jsName}(${p}) ? "YES" : "NO");`}`
          : spec.input === "single_int"
            ? `int ${p};\n    scanf("%d", &${p});\n    ${spec.output === "int" ? `printf("%d\\n", ${spec.jsName}(${p}));` : `${spec.jsName}(${p});`}`
            : spec.input === "word_list"
              ? `int n; char ${p}[205][205];\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) scanf("%200s", ${p}[i]);\n    ${spec.jsName}(${p}, n);`
              : `int n, ${p}[10005][2];\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) scanf("%d %d", &${p}[i][0], &${p}[i][1]);\n    ${spec.jsName}(${p}, n);`;

  return `#include <stdio.h>\n#include <string.h>\n\n${sig} {\n${body}\n}\n\n// --- Do not edit below (I/O runner) ---\nint main(void) {\n    ${mainBody}\n    return 0;\n}\n`;
}

function buildCSharp(spec: FunctionSpec): string {
  const method = snakeToPascal(spec.pyName);
  const p = spec.paramName ?? (spec.input === "string" ? "s" : spec.input === "single_int" ? "n" : spec.input === "word_list" ? "words" : spec.input === "intervals" ? "intervals" : "nums");
  const params =
    spec.input === "array_int_target"
      ? `int[] ${p}, int target`
      : spec.input === "array_int"
        ? `int[] ${p}`
        : spec.input === "string"
          ? `string ${p}`
          : spec.input === "single_int"
            ? `int ${p}`
            : spec.input === "word_list"
              ? `string[] ${p}`
              : `int[][] ${p}`;
  const retType =
    spec.output === "int"
      ? "int"
      : spec.output === "int_array"
        ? "int[]"
        : spec.output === "string_array"
          ? "string[]"
          : spec.output === "intervals"
            ? "int[][]"
            : spec.output === "string" || spec.output === "string_or_none"
              ? "string"
              : "bool";
  const defRet =
    spec.output === "int"
      ? "0"
      : spec.output === "int_array"
        ? "Array.Empty<int>()"
        : spec.output === "string_array"
          ? "Array.Empty<string>()"
          : spec.output === "intervals"
            ? "Array.Empty<int[]>()"
            : spec.output === "string" || spec.output === "string_or_none"
              ? '""'
              : "false";

  const reader =
    spec.input === "array_int_target"
      ? `var t = Console.In.ReadToEnd().Split((char[])null, StringSplitOptions.RemoveEmptyEntries);\n        int n = int.Parse(t[0]);\n        int[] ${p} = Array.ConvertAll(t[1..(n + 1)], int.Parse);\n        int target = int.Parse(t[n + 1]);\n        var ans = sol.${method}(${p}, target);`
      : spec.input === "array_int"
        ? `var t = Console.In.ReadToEnd().Split((char[])null, StringSplitOptions.RemoveEmptyEntries);\n        int n = int.Parse(t[0]);\n        int[] ${p} = Array.ConvertAll(t[1..(n + 1)], int.Parse);\n        var ans = sol.${method}(${p});`
        : spec.input === "string"
          ? `string ${p} = Console.ReadLine() ?? "";\n        var ans = sol.${method}(${p});`
          : spec.input === "single_int"
            ? `int ${p} = int.Parse(Console.In.ReadToEnd().Trim());\n        var ans = sol.${method}(${p});`
            : spec.input === "word_list"
              ? `var t = Console.In.ReadToEnd().Split((char[])null, StringSplitOptions.RemoveEmptyEntries);\n        var ${p} = t[1..];\n        var ans = sol.${method}(${p});`
              : `var t = Console.In.ReadToEnd().Split((char[])null, StringSplitOptions.RemoveEmptyEntries);\n        int n = int.Parse(t[0]);\n        int[][] ${p} = new int[n][];\n        for (int i = 0; i < n; i++) ${p}[i] = new[] { int.Parse(t[1 + i * 2]), int.Parse(t[2 + i * 2]) };\n        var ans = sol.${method}(${p});`;

  const printer =
    spec.output === "int_array" || spec.output === "string_array"
      ? `Console.WriteLine(string.Join(" ", ans));`
      : spec.output === "bool_tf"
        ? `Console.WriteLine(ans ? "true" : "false");`
        : spec.output === "bool_yesno"
          ? `Console.WriteLine(ans ? "YES" : "NO");`
          : spec.output === "string_or_none"
            ? `Console.WriteLine(string.IsNullOrEmpty(ans) ? "NONE" : ans);`
            : spec.output === "intervals"
              ? `foreach (var it in ans) Console.WriteLine($"{it[0]} {it[1]}");`
              : `Console.WriteLine(ans);`;

  return `using System;\nusing System.Collections.Generic;\n\npublic class Solution {\n    public ${retType} ${method}(${params}) {\n        // Write your code here\n        return ${defRet};\n    }\n}\n\n// --- Do not edit below (I/O runner) ---\nclass Program {\n    static void Main() {\n        var sol = new Solution();\n        ${reader}\n        ${printer}\n    }\n}\n`;
}

function buildGo(spec: FunctionSpec): string {
  const p = spec.paramName ?? (spec.input === "string" ? "s" : spec.input === "single_int" ? "n" : spec.input === "word_list" ? "words" : spec.input === "intervals" ? "intervals" : "nums");
  const params =
    spec.input === "array_int_target"
      ? `${p} []int, target int`
      : spec.input === "array_int"
        ? `${p} []int`
        : spec.input === "string"
          ? `${p} string`
          : spec.input === "single_int"
            ? `${p} int`
            : spec.input === "word_list"
              ? `${p} []string`
              : `${p} [][]int`;
  const retType =
    spec.output === "int"
      ? "int"
      : spec.output === "int_array"
        ? "[]int"
        : spec.output === "string_array"
          ? "[]string"
          : spec.output === "intervals"
            ? "[][]int"
            : spec.output === "string" || spec.output === "string_or_none"
              ? "string"
              : "bool";
  const defRet =
    spec.output === "int"
      ? "0"
      : spec.output === "string" || spec.output === "string_or_none"
        ? '""'
        : spec.output === "bool_tf" || spec.output === "bool_yesno"
          ? "false"
          : "nil";

  const reader =
    spec.input === "array_int_target"
      ? `in := bufio.NewReader(os.Stdin)\n\tvar n, target int\n\tfmt.Fscan(in, &n)\n\t${p} := make([]int, n)\n\tfor i := range ${p} {\n\t\tfmt.Fscan(in, &${p}[i])\n\t}\n\tfmt.Fscan(in, &target)\n\tans := ${spec.jsName}(${p}, target)`
      : spec.input === "array_int"
        ? `in := bufio.NewReader(os.Stdin)\n\tvar n int\n\tfmt.Fscan(in, &n)\n\t${p} := make([]int, n)\n\tfor i := range ${p} {\n\t\tfmt.Fscan(in, &${p}[i])\n\t}\n\tans := ${spec.jsName}(${p})`
        : spec.input === "string"
          ? `raw, _ := bufio.NewReader(os.Stdin).ReadString('\\n')\n\t${p} := strings.TrimSpace(raw)\n\tans := ${spec.jsName}(${p})`
          : spec.input === "single_int"
            ? `var ${p} int\n\tfmt.Scan(&${p})\n\tans := ${spec.jsName}(${p})`
            : spec.input === "word_list"
              ? `in := bufio.NewReader(os.Stdin)\n\tvar n int\n\tfmt.Fscan(in, &n)\n\t${p} := make([]string, n)\n\tfor i := range ${p} {\n\t\tfmt.Fscan(in, &${p}[i])\n\t}\n\tans := ${spec.jsName}(${p})`
              : `in := bufio.NewReader(os.Stdin)\n\tvar n int\n\tfmt.Fscan(in, &n)\n\t${p} := make([][]int, n)\n\tfor i := 0; i < n; i++ {\n\t\tvar a, b int\n\t\tfmt.Fscan(in, &a, &b)\n\t\t${p}[i] = []int{a, b}\n\t}\n\tans := ${spec.jsName}(${p})`;

  const printer =
    spec.output === "int_array"
      ? `for i, v := range ans {\n\t\tif i > 0 {\n\t\t\tfmt.Print(" ")\n\t\t}\n\t\tfmt.Print(v)\n\t}\n\tfmt.Println()`
      : spec.output === "string_array"
        ? `fmt.Println(strings.Join(ans, " "))`
        : spec.output === "bool_tf"
          ? `fmt.Println(ans)`
          : spec.output === "bool_yesno"
            ? `if ans {\n\t\tfmt.Println("YES")\n\t} else {\n\t\tfmt.Println("NO")\n\t}`
            : spec.output === "string_or_none"
              ? `if ans == "" {\n\t\tfmt.Println("NONE")\n\t} else {\n\t\tfmt.Println(ans)\n\t}`
              : spec.output === "intervals"
                ? `for _, it := range ans {\n\t\tfmt.Println(it[0], it[1])\n\t}`
                : `fmt.Println(ans)`;

  const importList = ['"fmt"'];
  if (spec.input !== "single_int") {
    importList.unshift('"bufio"');
    importList.push('"os"');
  }
  if (spec.input === "string" || spec.output === "string_array") {
    importList.push('"strings"');
  }
  importList.sort();
  const imports = importList.map((pkg) => `\t${pkg}`).join("\n");

  return `package main\n\nimport (\n${imports}\n)\n\nfunc ${spec.jsName}(${params}) ${retType} {\n\t// Write your code here\n\treturn ${defRet}\n}\n\n// --- Do not edit below (I/O runner) ---\nfunc main() {\n\t${reader}\n\t${printer}\n}\n`;
}

function buildRust(spec: FunctionSpec): string {
  const p = spec.paramName ?? (spec.input === "string" ? "s" : spec.input === "single_int" ? "n" : spec.input === "word_list" ? "words" : spec.input === "intervals" ? "intervals" : "nums");
  const params =
    spec.input === "array_int_target"
      ? `${p}: Vec<i64>, target: i64`
      : spec.input === "array_int"
        ? `${p}: Vec<i64>`
        : spec.input === "string"
          ? `${p}: String`
          : spec.input === "single_int"
            ? `${p}: i64`
            : spec.input === "word_list"
              ? `${p}: Vec<String>`
              : `${p}: Vec<Vec<i64>>`;
  const retType =
    spec.output === "int"
      ? "i64"
      : spec.output === "int_array"
        ? "Vec<i64>"
        : spec.output === "string_array"
          ? "Vec<String>"
          : spec.output === "intervals"
            ? "Vec<Vec<i64>>"
            : spec.output === "string" || spec.output === "string_or_none"
              ? "String"
              : "bool";
  const defRet =
    spec.output === "int"
      ? "0"
      : spec.output === "string" || spec.output === "string_or_none"
        ? "String::new()"
        : spec.output === "bool_tf" || spec.output === "bool_yesno"
          ? "false"
          : "vec![]";

  const reader =
    spec.input === "array_int_target"
      ? `let vals: Vec<i64> = raw.split_whitespace().map(|x| x.parse().unwrap()).collect();\n    let n = vals[0] as usize;\n    let ${p} = vals[1..=n].to_vec();\n    let target = vals[n + 1];\n    let ans = ${spec.pyName}(${p}, target);`
      : spec.input === "array_int"
        ? `let vals: Vec<i64> = raw.split_whitespace().map(|x| x.parse().unwrap()).collect();\n    let n = vals[0] as usize;\n    let ${p} = vals[1..=n].to_vec();\n    let ans = ${spec.pyName}(${p});`
        : spec.input === "string"
          ? `let ans = ${spec.pyName}(raw.trim().to_string());`
          : spec.input === "single_int"
            ? `let n: i64 = raw.trim().parse().unwrap();\n    let ans = ${spec.pyName}(n);`
            : spec.input === "word_list"
              ? `let ${p}: Vec<String> = raw.split_whitespace().skip(1).map(|w| w.to_string()).collect();\n    let ans = ${spec.pyName}(${p});`
              : `let vals: Vec<i64> = raw.split_whitespace().map(|x| x.parse().unwrap()).collect();\n    let n = vals[0] as usize;\n    let ${p}: Vec<Vec<i64>> = (0..n).map(|i| vec![vals[1 + i * 2], vals[2 + i * 2]]).collect();\n    let ans = ${spec.pyName}(${p});`;

  const printer =
    spec.output === "int_array" || spec.output === "string_array"
      ? `let out: Vec<String> = ans.iter().map(|x| x.to_string()).collect();\n    println!("{}", out.join(" "));`
      : spec.output === "bool_tf"
        ? `println!("{}", if ans { "true" } else { "false" });`
        : spec.output === "bool_yesno"
          ? `println!("{}", if ans { "YES" } else { "NO" });`
          : spec.output === "string_or_none"
            ? `println!("{}", if ans.is_empty() { "NONE" } else { &ans });`
            : spec.output === "intervals"
              ? `for it in ans { println!("{} {}", it[0], it[1]); }`
              : `println!("{}", ans);`;

  return `use std::io::{self, Read};\n\nfn ${spec.pyName}(${params}) -> ${retType} {\n    // Write your code here\n    ${defRet}\n}\n\n// --- Do not edit below (I/O runner) ---\nfn main() {\n    let mut raw = String::new();\n    io::stdin().read_to_string(&mut raw).unwrap();\n    ${reader}\n    ${printer}\n}\n`;
}

function buildPhp(spec: FunctionSpec): string {
  const p = spec.paramName ?? (spec.input === "string" ? "s" : spec.input === "single_int" ? "n" : spec.input === "word_list" ? "words" : spec.input === "intervals" ? "intervals" : "nums");
  const params = spec.input === "array_int_target" ? `$${p}, $target` : `$${p}`;
  const defRet =
    spec.output === "int"
      ? "0"
      : spec.output === "string" || spec.output === "string_or_none"
        ? '""'
        : spec.output === "bool_tf" || spec.output === "bool_yesno"
          ? "false"
          : "[]";
  const reader =
    spec.input === "array_int_target"
      ? `$v = array_map('intval', preg_split('/\\s+/', $raw));\n$n = $v[0];\n$ans = ${spec.jsName}(array_slice($v, 1, $n), $v[$n + 1]);`
      : spec.input === "array_int"
        ? `$v = array_map('intval', preg_split('/\\s+/', $raw));\n$n = $v[0];\n$ans = ${spec.jsName}(array_slice($v, 1, $n));`
        : spec.input === "string"
          ? `$ans = ${spec.jsName}($raw);`
          : spec.input === "single_int"
            ? `$ans = ${spec.jsName}((int)$raw);`
            : spec.input === "word_list"
              ? `$t = preg_split('/\\s+/', $raw);\n$ans = ${spec.jsName}(array_slice($t, 1));`
              : `$v = array_map('intval', preg_split('/\\s+/', $raw));\n$n = $v[0];\n$ivs = [];\nfor ($i = 0; $i < $n; $i++) $ivs[] = [$v[1 + $i * 2], $v[2 + $i * 2]];\n$ans = ${spec.jsName}($ivs);`;
  const printer =
    spec.output === "int_array" || spec.output === "string_array"
      ? `echo implode(" ", $ans) . "\\n";`
      : spec.output === "bool_tf"
        ? `echo ($ans ? "true" : "false") . "\\n";`
        : spec.output === "bool_yesno"
          ? `echo ($ans ? "YES" : "NO") . "\\n";`
          : spec.output === "string_or_none"
            ? `echo ($ans !== "" ? $ans : "NONE") . "\\n";`
            : spec.output === "intervals"
              ? `foreach ($ans as $it) echo $it[0] . " " . $it[1] . "\\n";`
              : `echo $ans . "\\n";`;

  return `<?php\nfunction ${spec.jsName}(${params}) {\n    // Write your code here\n    return ${defRet};\n}\n\n// --- Do not edit below (I/O runner) ---\n$raw = trim(stream_get_contents(STDIN));\n${reader}\n${printer}\n?>\n`;
}

function buildRuby(spec: FunctionSpec): string {
  const p = spec.paramName ?? (spec.input === "string" ? "s" : spec.input === "single_int" ? "n" : spec.input === "word_list" ? "words" : spec.input === "intervals" ? "intervals" : "nums");
  const params = spec.input === "array_int_target" ? `${p}, target` : p;
  const defRet = defaultPyReturn(spec.output).replace("False", "false");
  const reader =
    spec.input === "array_int_target"
      ? `v = STDIN.read.split.map(&:to_i)\nn = v[0]\nans = ${spec.pyName}(v[1, n], v[n + 1])`
      : spec.input === "array_int"
        ? `v = STDIN.read.split.map(&:to_i)\nn = v[0]\nans = ${spec.pyName}(v[1, n])`
        : spec.input === "string"
          ? `ans = ${spec.pyName}(STDIN.read.strip)`
          : spec.input === "single_int"
            ? `ans = ${spec.pyName}(STDIN.read.to_i)`
            : spec.input === "word_list"
              ? `ans = ${spec.pyName}(STDIN.read.split[1..])`
              : `v = STDIN.read.split.map(&:to_i)\nn = v[0]\nivs = (0...n).map { |i| [v[1 + i * 2], v[2 + i * 2]] }\nans = ${spec.pyName}(ivs)`;
  const printer =
    spec.output === "int_array" || spec.output === "string_array"
      ? `puts ans.join(" ")`
      : spec.output === "bool_tf"
        ? `puts ans ? "true" : "false"`
        : spec.output === "bool_yesno"
          ? `puts ans ? "YES" : "NO"`
          : spec.output === "string_or_none"
            ? `puts ans.empty? ? "NONE" : ans`
            : spec.output === "intervals"
              ? `ans.each { |s, e| puts "#{s} #{e}" }`
              : `puts ans`;

  return `def ${spec.pyName}(${params})\n  # Write your code here\n  ${defRet}\nend\n\n# --- Do not edit below (I/O runner) ---\n${reader}\n${printer}\n`;
}

function buildLeetCodeStarters(spec: FunctionSpec): Record<CodingLanguage, string> {
  return {
    python: buildPython(spec),
    javascript: buildJs(spec, false),
    typescript: buildJs(spec, true),
    cpp: buildCpp(spec),
    c: buildC(spec),
    java: buildJava(spec),
    csharp: buildCSharp(spec),
    go: buildGo(spec),
    rust: buildRust(spec),
    php: buildPhp(spec),
    ruby: buildRuby(spec),
  };
}

export const CODING_PRACTICE_PROBLEMS: PracticeProblem[] = [
  {
    slug: "two-sum",
    number: "01",
    title: "Two Sum",
    summary: "Find two distinct indices whose array elements add up to the target value.",
    category: "Arrays",
    tags: ["Arrays", "Hash Map"],
    difficulty: "easy",
    marks: 10,
    estimatedMinutes: 15,
    statement:
      "Given an array of integers and a target integer, print the zero-based indices of the two distinct numbers whose sum equals the target.\nAssume that exactly one valid solution exists, and do not use the same element twice.",
    inputFormat: "First line: n. Second line: n space-separated integers. Third line: target integer.",
    outputFormat: "Print the two zero-based indices in ascending order, separated by a single space.",
    constraints: "2 ≤ n ≤ 10⁴\n−10⁹ ≤ nums[i], target ≤ 10⁹",
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    hint: "Store each visited number and its index inside a hash map. For every new element x, check if (target - x) is already in the map.",
    testCases: [
      { name: "Example 1", input: "4\n2 7 11 15\n9", expected: "0 1" },
      { name: "Example 2", input: "3\n3 2 4\n6", expected: "1 2" },
      { name: "Duplicates", input: "2\n3 3\n6", expected: "0 1" },
      { name: "Negatives", input: "4\n-5 8 12 -2\n6", expected: "1 3" },
    ],
    starterCode: buildLeetCodeStarters({
      pyName: "two_sum",
      jsName: "twoSum",
      input: "array_int_target",
      output: "int_array",
    }),
  },
  {
    slug: "valid-parentheses",
    number: "02",
    title: "Valid Parentheses",
    summary: "Verify whether a string of brackets is properly opened and closed in order.",
    category: "Stack",
    tags: ["Stack", "Strings"],
    difficulty: "easy",
    marks: 10,
    estimatedMinutes: 15,
    statement:
      "Given a string containing only the bracket characters '(', ')', '{', '}', '[' and ']', determine whether the input string is valid.\nA string is valid if every opening bracket is closed by the same type of bracket in the correct LIFO order.",
    inputFormat: "A single line containing the bracket string s.",
    outputFormat: "Print true if the bracket sequence is valid, otherwise print false.",
    constraints: "1 ≤ |s| ≤ 10⁴\ns consists only of '()[]{}'",
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    hint: "Push opening brackets onto a stack. When you see a closing bracket, confirm the top of the stack holds the matching opener and pop it.",
    testCases: [
      { name: "Sequential", input: "()[]{}", expected: "true" },
      { name: "Nested", input: "({[]})", expected: "true" },
      { name: "Mismatch", input: "(]", expected: "false" },
      { name: "Wrong order", input: "([)]", expected: "false" },
    ],
    starterCode: buildLeetCodeStarters({
      pyName: "is_valid",
      jsName: "isValid",
      input: "string",
      output: "bool_tf",
    }),
  },
  {
    slug: "palindrome-string",
    number: "03",
    title: "Valid Palindrome",
    summary: "Check if a sentence reads the same forward and backward ignoring punctuation and case.",
    category: "Strings",
    tags: ["Strings", "Two Pointers"],
    difficulty: "easy",
    marks: 10,
    estimatedMinutes: 10,
    statement:
      "Given a line of text, convert all uppercase letters to lowercase and remove all non-alphanumeric characters.\nDetermine whether the resulting string reads the same from left to right and from right to left.",
    inputFormat: "A single line containing the string s.",
    outputFormat: "Print YES if s is a palindrome after normalization, otherwise print NO.",
    constraints: "1 ≤ |s| ≤ 10⁵",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    hint: "Place two pointers at the start and end of the string. Skip non-alphanumeric characters and compare lowercase values until the pointers meet.",
    testCases: [
      { name: "Classic phrase", input: "A man, a plan, a canal: Panama", expected: "YES" },
      { name: "Not palindrome", input: "race a car", expected: "NO" },
      { name: "Mixed punctuation", input: "No 'x' in Nixon", expected: "YES" },
      { name: "Digits", input: "12321", expected: "YES" },
    ],
    starterCode: buildLeetCodeStarters({
      pyName: "is_palindrome",
      jsName: "isPalindrome",
      input: "string",
      output: "bool_yesno",
    }),
  },
  {
    slug: "fizzbuzz",
    number: "04",
    title: "FizzBuzz Sequence",
    summary: "Generate numbers from 1 to n replacing multiples of 3, 5, and 15 with labels.",
    category: "Arrays",
    tags: ["Math", "Loops"],
    difficulty: "easy",
    marks: 10,
    estimatedMinutes: 10,
    statement:
      "Given a positive integer n, generate the sequence from 1 to n.\nReplace multiples of 3 with Fizz, multiples of 5 with Buzz, and multiples of both 3 and 5 with FizzBuzz.",
    inputFormat: "A single integer n.",
    outputFormat: "Print the n tokens on one line separated by single spaces.",
    constraints: "1 ≤ n ≤ 10⁴",
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    hint: "Check divisibility by 15 (both 3 and 5) before checking 3 or 5 individually.",
    testCases: [
      { name: "Up to 5", input: "5", expected: "1 2 Fizz 4 Buzz" },
      { name: "Up to 15", input: "15", expected: "1 2 Fizz 4 Buzz Fizz 7 8 Fizz Buzz 11 Fizz 13 14 FizzBuzz" },
      { name: "Up to 3", input: "3", expected: "1 2 Fizz" },
      { name: "Single", input: "1", expected: "1" },
    ],
    starterCode: buildLeetCodeStarters({
      pyName: "fizz_buzz",
      jsName: "fizzBuzz",
      input: "single_int",
      output: "string_array",
    }),
  },
  {
    slug: "binary-search",
    number: "05",
    title: "Binary Search",
    summary: "Locate a target value in a sorted integer array in logarithmic time.",
    category: "Searching",
    tags: ["Binary Search", "Arrays"],
    difficulty: "easy",
    marks: 10,
    estimatedMinutes: 12,
    statement:
      "Given a sorted ascending array of distinct integers and a target integer, find the zero-based index of the target.\nIf the target does not exist in the array, print -1.",
    inputFormat: "First line: n. Second line: n sorted integers. Third line: target integer.",
    outputFormat: "Print the zero-based index of target, or -1 if absent.",
    constraints: "1 ≤ n ≤ 10⁵\n−10⁹ ≤ nums[i], target ≤ 10⁹",
    timeComplexity: "O(log n)",
    spaceComplexity: "O(1)",
    hint: "Maintain left and right bounds. Check mid = left + (right - left) // 2 and discard half the search range on every step.",
    testCases: [
      { name: "Found middle", input: "6\n-1 0 3 5 9 12\n9", expected: "4" },
      { name: "Not found", input: "6\n-1 0 3 5 9 12\n2", expected: "-1" },
      { name: "Single match", input: "1\n7\n7", expected: "0" },
      { name: "Last element", input: "5\n2 4 6 8 10\n10", expected: "4" },
    ],
    starterCode: buildLeetCodeStarters({
      pyName: "binary_search",
      jsName: "binarySearch",
      input: "array_int_target",
      output: "int",
    }),
  },
  {
    slug: "reverse-array",
    number: "06",
    title: "Reverse Array",
    summary: "Reverse a list of integers using two pointers with constant extra space.",
    category: "Two Pointers",
    tags: ["Arrays", "Two Pointers"],
    difficulty: "easy",
    marks: 10,
    estimatedMinutes: 10,
    statement:
      "Given an integer n followed by n integers, reverse the order of elements in the array and print the reversed sequence.",
    inputFormat: "First line: n. Second line: n space-separated integers.",
    outputFormat: "Print the reversed integers separated by single spaces.",
    constraints: "1 ≤ n ≤ 10⁵\n−10⁹ ≤ nums[i] ≤ 10⁹",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    hint: "Swap nums[left] and nums[right], then increment left and decrement right while left < right.",
    testCases: [
      { name: "Odd length", input: "5\n1 2 3 4 5", expected: "5 4 3 2 1" },
      { name: "With negative", input: "4\n10 -3 7 2", expected: "2 7 -3 10" },
      { name: "Single item", input: "1\n42", expected: "42" },
      { name: "Duplicates", input: "6\n0 0 1 2 3 3", expected: "3 3 2 1 0 0" },
    ],
    starterCode: buildLeetCodeStarters({
      pyName: "reverse_array",
      jsName: "reverseArray",
      input: "array_int",
      output: "int_array",
    }),
  },
  {
    slug: "first-unique-char",
    number: "07",
    title: "First Unique Character",
    summary: "Find the index of the very first non-repeating character in a string.",
    category: "Hash Map",
    tags: ["Strings", "Hash Map"],
    difficulty: "easy",
    marks: 15,
    estimatedMinutes: 15,
    statement:
      "Given a lowercase English string s, find the first character that appears exactly once and return its zero-based index.\nIf every character repeats, print -1.",
    inputFormat: "A single line containing the lowercase string s.",
    outputFormat: "Print the zero-based index of the first unique character, or -1.",
    constraints: "1 ≤ |s| ≤ 10⁵\ns contains only lowercase English letters",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    hint: "Count frequencies in a first pass (array of size 26 or hash map), then scan the string again to find the first character with count 1.",
    testCases: [
      { name: "First char", input: "leetcode", expected: "0" },
      { name: "Middle char", input: "loveleetcode", expected: "2" },
      { name: "All repeat", input: "aabb", expected: "-1" },
      { name: "Classic word", input: "swiss", expected: "1" },
    ],
    starterCode: buildLeetCodeStarters({
      pyName: "first_unique_char",
      jsName: "firstUniqueChar",
      input: "string",
      output: "int",
    }),
  },
  {
    slug: "climbing-stairs",
    number: "08",
    title: "Climbing Stairs",
    summary: "Count the distinct ways to reach the top step taking 1 or 2 steps at a time.",
    category: "Dynamic Programming",
    tags: ["DP", "Fibonacci"],
    difficulty: "easy",
    marks: 15,
    estimatedMinutes: 15,
    statement:
      "You are climbing a staircase with n steps. Each time you can either climb 1 step or 2 steps.\nCompute how many distinct ways you can reach the top.",
    inputFormat: "A single integer n.",
    outputFormat: "Print the number of distinct ways to climb n stairs.",
    constraints: "1 ≤ n ≤ 45",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    hint: "The number of ways to reach step n equals ways(n - 1) + ways(n - 2). Track just the last two values iteratively.",
    testCases: [
      { name: "n = 2", input: "2", expected: "2" },
      { name: "n = 3", input: "3", expected: "3" },
      { name: "n = 5", input: "5", expected: "8" },
      { name: "n = 10", input: "10", expected: "89" },
    ],
    starterCode: buildLeetCodeStarters({
      pyName: "climb_stairs",
      jsName: "climbStairs",
      input: "single_int",
      output: "int",
    }),
  },
  {
    slug: "longest-common-prefix",
    number: "09",
    title: "Longest Common Prefix",
    summary: "Compute the longest prefix shared across all words in an array.",
    category: "Strings",
    tags: ["Strings", "Scanning"],
    difficulty: "easy",
    marks: 15,
    estimatedMinutes: 15,
    statement:
      "Given n words, find the longest common prefix string shared amongst all of them.\nIf there is no common prefix, print NONE.",
    inputFormat: "First line: integer n. Second line: n space-separated words.",
    outputFormat: "Print the longest common prefix, or NONE if no prefix is shared.",
    constraints: "1 ≤ n ≤ 200\n1 ≤ |word| ≤ 200",
    timeComplexity: "O(S)",
    spaceComplexity: "O(1)",
    hint: "Start with the first word as the candidate prefix and shrink it from the end until every remaining word starts with it.",
    testCases: [
      { name: "Short prefix", input: "3\nflower flow flight", expected: "fl" },
      { name: "No prefix", input: "3\ndog racecar car", expected: "NONE" },
      { name: "Longer prefix", input: "4\ninterview internet internal interval", expected: "inter" },
      { name: "Identical words", input: "2\ncode code", expected: "code" },
    ],
    starterCode: buildLeetCodeStarters({
      pyName: "longest_common_prefix",
      jsName: "longestCommonPrefix",
      input: "word_list",
      output: "string_or_none",
    }),
  },
  {
    slug: "maximum-subarray",
    number: "10",
    title: "Maximum Subarray",
    summary: "Apply Kadane's algorithm to find the largest possible contiguous subarray sum.",
    category: "Dynamic Programming",
    tags: ["DP", "Arrays", "Kadane"],
    difficulty: "medium",
    marks: 20,
    estimatedMinutes: 20,
    statement:
      "Given an integer array nums (which may contain negative values), find the contiguous non-empty subarray with the largest sum and print its sum.",
    inputFormat: "First line: integer n. Second line: n space-separated integers.",
    outputFormat: "Print a single integer representing the maximum subarray sum.",
    constraints: "1 ≤ n ≤ 10⁵\n−10⁴ ≤ nums[i] ≤ 10⁴",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    hint: "Maintain current = max(num, current + num) and update best = max(best, current) as you iterate left to right.",
    testCases: [
      { name: "Mixed values", input: "9\n-2 1 -3 4 -1 2 1 -5 4", expected: "6" },
      { name: "Single element", input: "1\n1", expected: "1" },
      { name: "Mostly positive", input: "5\n5 4 -1 7 8", expected: "23" },
      { name: "All negative", input: "4\n-8 -3 -6 -2", expected: "-2" },
    ],
    starterCode: buildLeetCodeStarters({
      pyName: "max_sub_array",
      jsName: "maxSubArray",
      input: "array_int",
      output: "int",
    }),
  },
  {
    slug: "container-most-water",
    number: "11",
    title: "Container With Most Water",
    summary: "Pick two vertical lines that form a container holding the maximum water.",
    category: "Two Pointers",
    tags: ["Two Pointers", "Greedy"],
    difficulty: "medium",
    marks: 20,
    estimatedMinutes: 20,
    statement:
      "You are given n non-negative integers representing the heights of vertical lines spaced 1 unit apart.\nFind two lines that, together with the x-axis, form a container holding the maximum amount of water.",
    inputFormat: "First line: integer n. Second line: n non-negative heights.",
    outputFormat: "Print a single integer — the maximum water area.",
    constraints: "2 ≤ n ≤ 10⁵\n0 ≤ height[i] ≤ 10⁴",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    hint: "Start pointers at both ends. At each step, compute area and move the pointer pointing to the shorter line inward.",
    testCases: [
      { name: "Example 1", input: "9\n1 8 6 2 5 4 8 3 7", expected: "49" },
      { name: "Minimal", input: "2\n1 1", expected: "1" },
      { name: "Symmetric", input: "5\n4 3 2 1 4", expected: "16" },
      { name: "Small mix", input: "4\n1 2 1 3", expected: "4" },
    ],
    starterCode: buildLeetCodeStarters({
      pyName: "max_area",
      jsName: "maxArea",
      paramName: "height",
      input: "array_int",
      output: "int",
    }),
  },
  {
    slug: "product-except-self",
    number: "12",
    title: "Product Except Self",
    summary: "Build an array where every index holds the product of all other elements without division.",
    category: "Arrays",
    tags: ["Prefix Sum", "Arrays"],
    difficulty: "medium",
    marks: 25,
    estimatedMinutes: 25,
    statement:
      "Given an integer array nums, output an array answer such that answer[i] equals the product of all elements of nums except nums[i].\nSolve it in O(n) time without using the division operator.",
    inputFormat: "First line: integer n. Second line: n space-separated integers.",
    outputFormat: "Print n space-separated integers representing the answer array.",
    constraints: "2 ≤ n ≤ 10⁵\n−30 ≤ nums[i] ≤ 30",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1) extra",
    hint: "Do one left-to-right pass storing prefix products, then a right-to-left pass multiplying each slot by the running suffix product.",
    testCases: [
      { name: "Increasing", input: "4\n1 2 3 4", expected: "24 12 8 6" },
      { name: "Contains zero", input: "5\n-1 1 0 -3 3", expected: "0 0 9 0 0" },
      { name: "Three items", input: "3\n2 3 4", expected: "12 8 6" },
      { name: "Two items", input: "2\n5 9", expected: "9 5" },
    ],
    starterCode: buildLeetCodeStarters({
      pyName: "product_except_self",
      jsName: "productExceptSelf",
      input: "array_int",
      output: "int_array",
    }),
  },
  {
    slug: "longest-unique-substring",
    number: "13",
    title: "Longest Unique Substring",
    summary: "Use a sliding window to find the longest substring with all distinct characters.",
    category: "Sliding Window",
    tags: ["Sliding Window", "Hash Map", "Strings"],
    difficulty: "medium",
    marks: 25,
    estimatedMinutes: 25,
    statement:
      "Given a string s, find the length of the longest contiguous substring that contains no repeating characters.",
    inputFormat: "A single line containing the string s.",
    outputFormat: "Print the maximum length as a single integer.",
    constraints: "1 ≤ |s| ≤ 10⁵",
    timeComplexity: "O(n)",
    spaceComplexity: "O(min(n, alphabet))",
    hint: "Keep a hash map of each character's last seen index. Advance the left edge of the window past any duplicate inside the current window.",
    testCases: [
      { name: "Repeating mix", input: "abcabcbb", expected: "3" },
      { name: "Single char", input: "bbbbb", expected: "1" },
      { name: "Overlapping", input: "pwwkew", expected: "3" },
      { name: "Window shift", input: "dvdf", expected: "3" },
    ],
    starterCode: buildLeetCodeStarters({
      pyName: "length_of_longest_substring",
      jsName: "lengthOfLongestSubstring",
      input: "string",
      output: "int",
    }),
  },
  {
    slug: "merge-intervals",
    number: "14",
    title: "Merge Intervals",
    summary: "Sort and combine all overlapping numeric intervals into disjoint ranges.",
    category: "Sorting",
    tags: ["Sorting", "Intervals"],
    difficulty: "medium",
    marks: 25,
    estimatedMinutes: 25,
    statement:
      "Given n intervals represented by [start, end], merge all overlapping intervals and print the resulting non-overlapping intervals sorted by start value.",
    inputFormat: "First line: integer n. Next n lines: two space-separated integers start and end.",
    outputFormat: "Print each merged interval on its own line as start end.",
    constraints: "1 ≤ n ≤ 10⁴\n0 ≤ start ≤ end ≤ 10⁶",
    timeComplexity: "O(n log n)",
    spaceComplexity: "O(n)",
    hint: "Sort intervals by start time. If the next interval starts at or before the current merged end, extend the end with max(end, nextEnd).",
    testCases: [
      { name: "Standard", input: "4\n1 3\n2 6\n8 10\n15 18", expected: "1 6\n8 10\n15 18" },
      { name: "Touching edges", input: "2\n1 4\n4 5", expected: "1 5" },
      { name: "Unsorted input", input: "3\n5 8\n1 3\n2 6", expected: "1 8" },
      { name: "Nested interval", input: "2\n1 10\n2 3", expected: "1 10" },
    ],
    starterCode: buildLeetCodeStarters({
      pyName: "merge",
      jsName: "merge",
      input: "intervals",
      output: "intervals",
    }),
  },
  {
    slug: "trapping-rain-water",
    number: "15",
    title: "Trapping Rain Water",
    summary: "Compute the total rainwater retained between elevation bars after rainfall.",
    category: "Two Pointers",
    tags: ["Two Pointers", "Stack", "Hard"],
    difficulty: "hard",
    marks: 35,
    estimatedMinutes: 35,
    statement:
      "Given n non-negative integers representing an elevation map where the width of each bar is 1, compute how much water can be trapped after raining.",
    inputFormat: "First line: integer n. Second line: n non-negative heights.",
    outputFormat: "Print a single integer representing total units of trapped water.",
    constraints: "1 ≤ n ≤ 10⁵\n0 ≤ height[i] ≤ 10⁵",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    hint: "Track leftMax and rightMax with two inward pointers. Water above the shorter side equals its max height minus its current height.",
    testCases: [
      { name: "Classic map", input: "12\n0 1 0 2 1 0 1 3 2 1 2 1", expected: "6" },
      { name: "Deep basin", input: "6\n4 2 0 3 2 5", expected: "9" },
      { name: "Simple valley", input: "3\n3 0 2", expected: "2" },
      { name: "Monotonic", input: "4\n1 2 3 4", expected: "0" },
    ],
    starterCode: buildLeetCodeStarters({
      pyName: "trap",
      jsName: "trap",
      paramName: "height",
      input: "array_int",
      output: "int",
    }),
  },
];

export const CODING_PRACTICE_CATEGORIES = [
  "All",
  ...Array.from(new Set(CODING_PRACTICE_PROBLEMS.map((problem) => problem.category))),
];

export function getCodingPracticeProblem(slug: string): PracticeProblem | undefined {
  return CODING_PRACTICE_PROBLEMS.find((problem) => problem.slug === slug);
}

export function getAdjacentProblems(slug: string): {
  prev?: PracticeProblem;
  next?: PracticeProblem;
} {
  const index = CODING_PRACTICE_PROBLEMS.findIndex((problem) => problem.slug === slug);
  if (index === -1) return {};
  return {
    prev: index > 0 ? CODING_PRACTICE_PROBLEMS[index - 1] : undefined,
    next:
      index < CODING_PRACTICE_PROBLEMS.length - 1
        ? CODING_PRACTICE_PROBLEMS[index + 1]
        : undefined,
  };
}
