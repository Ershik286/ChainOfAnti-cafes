namespace AntiCafe.ORM.Data {
    /// <summary>Информация о филиале сети.</summary>
    public sealed record BranchInfo(int Id, string Name);

    /// <summary>
    /// Справочник филиалов сети антикафе.
    /// Отдельной таблицы филиалов в учебном проекте нет, поэтому названия хранятся здесь.
    /// </summary>
    public static class BranchDirectory {
        private static readonly Dictionary<int, string> Names = new() {
            [1] = "Центральный филиал",
            [2] = "Филиал на Ленина"
        };

        public static IReadOnlyList<BranchInfo> All =>
            Names.OrderBy(pair => pair.Key).Select(pair => new BranchInfo(pair.Key, pair.Value)).ToList();

        public static string GetName(int? branchId) {
            return branchId.HasValue && Names.TryGetValue(branchId.Value, out var name)
                ? name
                : "Вся сеть";
        }

        public static bool Exists(int branchId) => Names.ContainsKey(branchId);
    }
}
