// The curriculum: 90 core problems (one a day for about three months) followed
// by 30 harder "level up" problems. Order matters: the site always suggests the
// first problem in this list that has not been solved yet.
//
// Problem ids are LeetCode's own problem numbers. Run `npm run verify-plan`
// after editing to check every entry against LeetCode.

export const TOPICS = [
  {
    id: 'warmup',
    name: 'Python warm-up',
    goal: 'Get comfortable writing Python on LeetCode before the patterns start.',
    ideas: [
      'Coming from Kotlin: no braces or semicolons. Indentation is the block, and `for i in range(n)` replaces `for (i in 0 until n)`.',
      'A list is your array (`nums[i]`, `len(nums)`, `nums.append(x)`) and a dict is your HashMap.',
      'Integer division is `//` and remainder is `%`. A single `/` always gives a float.',
      'LeetCode wraps your code in `class Solution:`. You only fill in the method body.',
    ],
    python: `nums = [3, 1, 2]
for i, x in enumerate(nums):     # index and value together
    print(i, x)

total = sum(nums)                # 6
biggest = max(nums)              # 3
squares = [x * x for x in nums]  # list comprehension

s = "hello"
s[::-1]                          # "olleh" (a reversed copy)
str(121) == str(121)[::-1]       # True: palindrome check

value = {"I": 1, "V": 5}         # dict literal
value["V"]                       # 5
7 // 2, 7 % 2                    # (3, 1)`,
  },
  {
    id: 'arrays',
    name: 'Arrays & Hashing',
    goal: 'Trade memory for speed: use a set or dict to replace a nested loop.',
    ideas: [
      '"Have I seen this before?" calls for a set. "How many times?" or "where?" calls for a dict.',
      'A dict lookup is O(1) on average, so one pass with a dict often replaces an O(n²) double loop.',
      'Sorting first, at O(n log n), is a simple fallback when hashing feels awkward.',
      'Running values (a prefix sum, a product so far, the minimum so far) answer many questions in one pass.',
    ],
    python: `from collections import Counter, defaultdict

seen = set()
if x in seen: ...                # O(1) membership test
seen.add(x)

count = Counter("banana")        # {'a': 3, 'n': 2, 'b': 1}
count.most_common(2)             # [('a', 3), ('n', 2)]

groups = defaultdict(list)       # missing keys start as []
groups[key].append(word)

index = {}                       # value -> index
for i, x in enumerate(nums):
    if target - x in index:
        return [index[target - x], i]
    index[x] = i

nums.sort()                      # in place
sorted(nums, reverse=True)       # returns a new list`,
  },
  {
    id: 'two-pointers',
    name: 'Two Pointers',
    goal: 'Walk two indexes through an array or string instead of nesting loops.',
    ideas: [
      'Opposite ends moving inward: palindromes, pair sums on a sorted array, container problems.',
      'Same direction, slow and fast: filtering in place, where a write index trails a read index.',
      'If the input is unsorted and order does not matter, sorting first often unlocks this pattern.',
    ],
    python: `l, r = 0, len(nums) - 1
while l < r:
    total = nums[l] + nums[r]
    if total == target:
        return [l, r]
    if total < target:
        l += 1
    else:
        r -= 1

nums[l], nums[r] = nums[r], nums[l]   # swap without a temp

write = 0                             # filter in place
for x in nums:
    if x != 0:
        nums[write] = x
        write += 1

c.isalnum(), c.lower()                # handy for palindromes`,
  },
  {
    id: 'sliding-window',
    name: 'Sliding Window',
    goal: 'Track a contiguous run by growing the right edge and shrinking the left.',
    ideas: [
      'Trigger words: "longest" or "shortest" substring or subarray, and "contiguous".',
      'Fixed size: add the element that entered, subtract the one that left.',
      'Variable size: move the right edge every step, and shrink from the left while the window is invalid.',
      'Each element enters and leaves once, so the total work is O(n) even with the inner while loop.',
    ],
    python: `l = 0
best = 0
window = set()
for r, ch in enumerate(s):
    while ch in window:          # shrink until valid again
        window.remove(s[l])
        l += 1
    window.add(ch)
    best = max(best, r - l + 1)

cur = sum(nums[:k])              # fixed window of size k
best = cur
for r in range(k, len(nums)):
    cur += nums[r] - nums[r - k]
    best = max(best, cur)`,
  },
  {
    id: 'stack',
    name: 'Stack',
    goal: 'Use last-in, first-out order to match pairs and remember unfinished work.',
    ideas: [
      'Matching brackets, undo, and evaluating expressions are all stack problems.',
      'Monotonic stack: hold the indexes whose answer is not known yet, and pop them when a larger value arrives.',
      'In Python a plain list is the stack: `append` pushes, `pop` pops, `[-1]` peeks.',
    ],
    python: `stack = []
stack.append(x)                  # push
top = stack[-1]                  # peek
x = stack.pop()                  # pop
if not stack: ...                # empty check

pairs = {")": "(", "]": "[", "}": "{"}

res = [0] * len(temps)           # monotonic stack
stack = []                       # indexes still waiting for a warmer day
for i, t in enumerate(temps):
    while stack and temps[stack[-1]] < t:
        j = stack.pop()
        res[j] = i - j
    stack.append(i)

int(a / b)                       # division that truncates toward zero`,
  },
  {
    id: 'binary-search',
    name: 'Binary Search',
    goal: 'Halve the search space each step, on sorted arrays and on ranges of possible answers.',
    ideas: [
      'Sorted input, or "find the smallest X such that…", points to binary search.',
      'Decide what `l` and `r` mean and keep that true on every loop. Most bugs here are off by one.',
      'Searching the answer: if you can test a guess in O(n) and every larger guess also passes, binary search the guess.',
    ],
    python: `l, r = 0, len(nums) - 1
while l <= r:
    mid = (l + r) // 2
    if nums[mid] == target:
        return mid
    if nums[mid] < target:
        l = mid + 1
    else:
        r = mid - 1
return -1                        # l is now the insert position

l, r = lo, hi                    # smallest value where ok() is True
while l < r:
    mid = (l + r) // 2
    if ok(mid):
        r = mid
    else:
        l = mid + 1
return l

import bisect                    # built in, once you can write it by hand
bisect.bisect_left(nums, target)`,
  },
  {
    id: 'linked-list',
    name: 'Linked List',
    goal: 'Rewire next pointers confidently without losing nodes.',
    ideas: [
      'Draw it. Three boxes and arrows on paper beat staring at the code.',
      'A dummy head node removes the special cases for an empty list and for deleting the first node.',
      'Slow and fast pointers find the middle and detect cycles.',
      'Save `next` before you overwrite a pointer.',
    ],
    python: `class ListNode:                  # LeetCode gives you this
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

prev, cur = None, head           # reverse a list
while cur:
    nxt = cur.next
    cur.next = prev
    prev, cur = cur, nxt
return prev

dummy = ListNode()               # build a new list
tail = dummy
tail.next = node
tail = tail.next
return dummy.next

slow = fast = head               # middle and cycle detection
while fast and fast.next:
    slow = slow.next
    fast = fast.next.next`,
  },
  {
    id: 'trees',
    name: 'Trees',
    goal: 'Think recursively: solve it for one node and trust the recursion for the children.',
    ideas: [
      'Depth-first: ask "what do I need back from my left and right subtrees?" The base case is `if not root`.',
      'Breadth-first with a queue: anything level by level, or closest to the root.',
      'In a binary search tree, left < node < right, and an inorder walk visits values in sorted order.',
      'Many problems return one thing while tracking another, such as returning height while updating the best diameter.',
    ],
    python: `class TreeNode:                  # LeetCode gives you this
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def depth(root):                 # depth-first
    if not root:
        return 0
    return 1 + max(depth(root.left), depth(root.right))

from collections import deque

q = deque([root])                # breadth-first (check root first)
while q:
    level = []
    for _ in range(len(q)):      # one pass of this loop = one level
        node = q.popleft()
        level.append(node.val)
        if node.left:
            q.append(node.left)
        if node.right:
            q.append(node.right)`,
  },
  {
    id: 'heap',
    name: 'Heap / Priority Queue',
    goal: 'Keep the smallest or largest item instantly reachable while the collection changes.',
    ideas: [
      '"Top K", "Kth largest" and "K closest" usually mean a heap of size K.',
      'Push and pop cost O(log n). Peeking at the smallest item is O(1).',
      'Python\'s `heapq` is a min-heap only. For a max-heap, push negated values.',
    ],
    python: `import heapq

heap = []
heapq.heappush(heap, 5)
smallest = heap[0]               # peek
smallest = heapq.heappop(heap)

heapq.heapify(nums)              # list -> heap in O(n)

max_heap = [-x for x in nums]    # max-heap by negating
heapq.heapify(max_heap)
largest = -heapq.heappop(max_heap)

for x in nums:                   # keep the k largest
    heapq.heappush(heap, x)
    if len(heap) > k:
        heapq.heappop(heap)
# heap[0] is now the kth largest

heapq.heappush(heap, (dist, x, y))   # tuples compare by first item`,
  },
  {
    id: 'backtracking',
    name: 'Backtracking',
    goal: 'Build candidates one choice at a time, and undo each choice on the way back.',
    ideas: [
      'Trigger words: "all subsets", "all permutations", "all combinations", "generate every valid…".',
      'The template is choose, recurse, un-choose.',
      'Draw the decision tree for a tiny input first. The code is a walk over that tree.',
      'Append a copy of the path (`path[:]`), because the same list keeps changing underneath you.',
    ],
    python: `res = []
path = []

def backtrack(i):
    if i == len(nums):
        res.append(path[:])      # a copy, not the live list
        return
    path.append(nums[i])         # choose
    backtrack(i + 1)
    path.pop()                   # un-choose
    backtrack(i + 1)             # skip nums[i]

backtrack(0)
return res`,
  },
  {
    id: 'graphs',
    name: 'Graphs',
    goal: 'Explore connected things, both grids and node lists, without visiting anything twice.',
    ideas: [
      'A grid is a graph: each cell\'s neighbours are up, down, left and right.',
      'Depth-first or breadth-first plus a visited set covers most problems. Breadth-first gives the shortest path when edges have no weights.',
      '"Prerequisites" or "ordering" means a directed graph: detect cycles or sort topologically.',
      'When you are given edge pairs, build an adjacency list first.',
    ],
    python: `from collections import deque, defaultdict

rows, cols = len(grid), len(grid[0])
dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]

def dfs(r, c):
    if r < 0 or c < 0 or r == rows or c == cols or grid[r][c] != "1":
        return
    grid[r][c] = "0"             # mark visited
    for dr, dc in dirs:
        dfs(r + dr, c + dc)

graph = defaultdict(list)        # adjacency list
for a, b in edges:
    graph[a].append(b)

q = deque([start])               # breadth-first
seen = {start}
while q:
    node = q.popleft()
    for nxt in graph[node]:
        if nxt not in seen:
            seen.add(nxt)
            q.append(nxt)`,
  },
  {
    id: 'dp',
    name: 'Dynamic Programming',
    goal: 'Break a problem into overlapping subproblems and reuse their answers.',
    ideas: [
      'Start with plain recursion: "what choices do I have at step i?" Then cache it. That is already dynamic programming.',
      'Say the state in words before coding: "dp[i] is the best answer using the first i items".',
      'Trigger words: "number of ways", "minimum cost", "longest", "can you reach".',
      'Write the bottom-up table only after the top-down version feels natural.',
    ],
    python: `from functools import cache

@cache                           # top-down: memoised recursion
def ways(i):
    if i <= 1:
        return 1
    return ways(i - 1) + ways(i - 2)

dp = [0] * (n + 1)               # bottom-up table
dp[0] = dp[1] = 1
for i in range(2, n + 1):
    dp[i] = dp[i - 1] + dp[i - 2]

dp = [amount + 1] * (amount + 1) # a "too big" start when minimising
dp[0] = 0
float("inf")                     # or real infinity

grid = [[0] * cols for _ in range(rows)]   # 2D table, never [[0] * c] * r`,
  },
  {
    id: 'greedy',
    name: 'Greedy & Intervals',
    goal: 'Make the best local choice at each step, and know when that is actually safe.',
    ideas: [
      'Greedy works when the locally best choice never hurts later. Try to argue why before trusting it.',
      'Interval problems almost always start with a sort: by start to merge, by end to keep the most.',
      'Track one running value, such as the farthest reach or the current end, instead of a table.',
    ],
    python: `intervals.sort(key=lambda x: x[0])   # sort by start

merged = [intervals[0]]
for start, end in intervals[1:]:
    if start <= merged[-1][1]:       # overlaps the last one
        merged[-1][1] = max(merged[-1][1], end)
    else:
        merged.append([start, end])

reach = 0                            # farthest index reachable
for i, jump in enumerate(nums):
    if i > reach:
        return False
    reach = max(reach, i + jump)
return True`,
  },
  {
    id: 'bits',
    name: 'Bits & Math',
    goal: 'Recognise the handful of bit tricks that interviews actually use.',
    ideas: [
      'XOR cancels pairs: `a ^ a` is 0 and `a ^ 0` is a.',
      '`n & (n - 1)` clears the lowest set bit, `n & 1` reads the last bit, and `n >> 1` drops it.',
      'Python integers never overflow, so 32-bit limits rarely matter.',
    ],
    python: `x = 0
for n in nums:
    x ^= n                       # pairs cancel, the single one remains

count = 0
while n:
    n &= n - 1                   # drop the lowest set bit
    count += 1

bin(5)                           # '0b101'
bin(5).count("1")                # 2
1 << 3                           # 8
n >> 1, n & 1                    # halve, read the last bit`,
  },
];

const E = 'Easy';
const M = 'Medium';
const H = 'Hard';

// [LeetCode number, title, slug, difficulty, topic id, what it teaches]
const CORE = [
  // Python warm-up
  [412, 'Fizz Buzz', 'fizz-buzz', E, 'warmup', 'Loops, if/elif and the % operator'],
  [1480, 'Running Sum of 1d Array', 'running-sum-of-1d-array', E, 'warmup', 'Walking a list while carrying a running total'],
  [1672, 'Richest Customer Wealth', 'richest-customer-wealth', E, 'warmup', 'Nested lists with sum() and max()'],
  [9, 'Palindrome Number', 'palindrome-number', E, 'warmup', 'Digits versus strings, and slicing with [::-1]'],
  [13, 'Roman to Integer', 'roman-to-integer', E, 'warmup', 'Your first dict used as a lookup table'],

  // Arrays & Hashing
  [217, 'Contains Duplicate', 'contains-duplicate', E, 'arrays', 'Set membership instead of a double loop'],
  [242, 'Valid Anagram', 'valid-anagram', E, 'arrays', 'Counting characters with a dict or Counter'],
  [1, 'Two Sum', 'two-sum', E, 'arrays', 'The value-to-index dict, the most reused trick in interviews'],
  [169, 'Majority Element', 'majority-element', E, 'arrays', 'Frequency counting, then try Boyer-Moore voting'],
  [88, 'Merge Sorted Array', 'merge-sorted-array', E, 'arrays', 'Filling from the back with index pointers'],
  [121, 'Best Time to Buy and Sell Stock', 'best-time-to-buy-and-sell-stock', E, 'arrays', 'One pass while tracking the minimum so far'],
  [49, 'Group Anagrams', 'group-anagrams', M, 'arrays', 'Choosing a good dict key'],
  [347, 'Top K Frequent Elements', 'top-k-frequent-elements', M, 'arrays', 'Counter plus sorting, a heap, or buckets'],
  [238, 'Product of Array Except Self', 'product-of-array-except-self', M, 'arrays', 'Prefix and suffix products'],
  [128, 'Longest Consecutive Sequence', 'longest-consecutive-sequence', M, 'arrays', 'Set lookups to find where a run starts'],
  [53, 'Maximum Subarray', 'maximum-subarray', M, 'arrays', 'Kadane\'s algorithm: extend the running sum or restart it'],

  // Two Pointers
  [125, 'Valid Palindrome', 'valid-palindrome', E, 'two-pointers', 'Two pointers moving inward, skipping what does not count'],
  [283, 'Move Zeroes', 'move-zeroes', E, 'two-pointers', 'A read pointer and a write pointer'],
  [26, 'Remove Duplicates from Sorted Array', 'remove-duplicates-from-sorted-array', E, 'two-pointers', 'Overwriting in place with a slow pointer'],
  [167, 'Two Sum II - Input Array Is Sorted', 'two-sum-ii-input-array-is-sorted', M, 'two-pointers', 'Sorted input: move the pointer that fixes the sum'],
  [15, '3Sum', '3sum', M, 'two-pointers', 'Sort, fix one number, two-pointer the rest, skip duplicates'],
  [11, 'Container With Most Water', 'container-with-most-water', M, 'two-pointers', 'Why moving the shorter side is always safe'],
  [75, 'Sort Colors', 'sort-colors', M, 'two-pointers', 'Three-way partitioning in one pass'],

  // Sliding Window
  [643, 'Maximum Average Subarray I', 'maximum-average-subarray-i', E, 'sliding-window', 'Fixed-size window: add one, drop one'],
  [3, 'Longest Substring Without Repeating Characters', 'longest-substring-without-repeating-characters', M, 'sliding-window', 'A variable window backed by a set'],
  [209, 'Minimum Size Subarray Sum', 'minimum-size-subarray-sum', M, 'sliding-window', 'Shrinking the window while it still qualifies'],
  [424, 'Longest Repeating Character Replacement', 'longest-repeating-character-replacement', M, 'sliding-window', 'Judging a window by its character counts'],
  [567, 'Permutation in String', 'permutation-in-string', M, 'sliding-window', 'A fixed window compared by character counts'],

  // Stack
  [20, 'Valid Parentheses', 'valid-parentheses', E, 'stack', 'Push the openers, pop and match the closers'],
  [232, 'Implement Queue using Stacks', 'implement-queue-using-stacks', E, 'stack', 'Two stacks, moving items only when needed'],
  [155, 'Min Stack', 'min-stack', M, 'stack', 'Storing extra state alongside each element'],
  [150, 'Evaluate Reverse Polish Notation', 'evaluate-reverse-polish-notation', M, 'stack', 'A stack of operands, with care around division'],
  [739, 'Daily Temperatures', 'daily-temperatures', M, 'stack', 'A monotonic stack of unresolved indexes'],

  // Binary Search
  [704, 'Binary Search', 'binary-search', E, 'binary-search', 'The template: l, r, mid and what stays true each loop'],
  [35, 'Search Insert Position', 'search-insert-position', E, 'binary-search', 'What l means when the loop ends'],
  [278, 'First Bad Version', 'first-bad-version', E, 'binary-search', 'Searching for a boundary rather than a value'],
  [74, 'Search a 2D Matrix', 'search-a-2d-matrix', M, 'binary-search', 'Treating a grid as one sorted list'],
  [875, 'Koko Eating Bananas', 'koko-eating-bananas', M, 'binary-search', 'Binary search on the answer'],
  [153, 'Find Minimum in Rotated Sorted Array', 'find-minimum-in-rotated-sorted-array', M, 'binary-search', 'Deciding which half is still sorted'],
  [33, 'Search in Rotated Sorted Array', 'search-in-rotated-sorted-array', M, 'binary-search', 'The sorted-half check plus a target range test'],

  // Linked List
  [206, 'Reverse Linked List', 'reverse-linked-list', E, 'linked-list', 'Rewiring with prev, cur and next'],
  [21, 'Merge Two Sorted Lists', 'merge-two-sorted-lists', E, 'linked-list', 'A dummy head and a tail pointer'],
  [141, 'Linked List Cycle', 'linked-list-cycle', E, 'linked-list', 'Fast and slow pointers'],
  [876, 'Middle of the Linked List', 'middle-of-the-linked-list', E, 'linked-list', 'A fast pointer that moves twice as far'],
  [19, 'Remove Nth Node From End of List', 'remove-nth-node-from-end-of-list', M, 'linked-list', 'Two pointers n apart, with a dummy head'],
  [2, 'Add Two Numbers', 'add-two-numbers', M, 'linked-list', 'Digit by digit with a carry'],
  [143, 'Reorder List', 'reorder-list', M, 'linked-list', 'Find the middle, reverse, merge: three earlier skills combined'],
  [146, 'LRU Cache', 'lru-cache', M, 'linked-list', 'Hash map plus doubly linked list. Android\'s LruCache is this.'],

  // Trees
  [94, 'Binary Tree Inorder Traversal', 'binary-tree-inorder-traversal', E, 'trees', 'Your first recursive tree walk'],
  [226, 'Invert Binary Tree', 'invert-binary-tree', E, 'trees', 'Do something at a node, then recurse into the children'],
  [104, 'Maximum Depth of Binary Tree', 'maximum-depth-of-binary-tree', E, 'trees', 'Returning a value up the recursion'],
  [100, 'Same Tree', 'same-tree', E, 'trees', 'Recursing over two trees together'],
  [543, 'Diameter of Binary Tree', 'diameter-of-binary-tree', E, 'trees', 'Return the height, track the best answer on the side'],
  [110, 'Balanced Binary Tree', 'balanced-binary-tree', E, 'trees', 'A bottom-up check with an early exit'],
  [102, 'Binary Tree Level Order Traversal', 'binary-tree-level-order-traversal', M, 'trees', 'Breadth-first with a deque, one level per loop'],
  [199, 'Binary Tree Right Side View', 'binary-tree-right-side-view', M, 'trees', 'Breadth-first, keeping the last node of each level'],
  [235, 'Lowest Common Ancestor of a Binary Search Tree', 'lowest-common-ancestor-of-a-binary-search-tree', M, 'trees', 'Using the ordering to choose a side'],
  [98, 'Validate Binary Search Tree', 'validate-binary-search-tree', M, 'trees', 'Passing allowed low and high bounds down'],
  [230, 'Kth Smallest Element in a BST', 'kth-smallest-element-in-a-bst', M, 'trees', 'An inorder walk visits a search tree in sorted order'],

  // Heap
  [703, 'Kth Largest Element in a Stream', 'kth-largest-element-in-a-stream', E, 'heap', 'A min-heap capped at size k'],
  [1046, 'Last Stone Weight', 'last-stone-weight', E, 'heap', 'A max-heap made by negating values'],
  [215, 'Kth Largest Element in an Array', 'kth-largest-element-in-an-array', M, 'heap', 'A size-k heap, and a first look at quickselect'],
  [973, 'K Closest Points to Origin', 'k-closest-points-to-origin', M, 'heap', 'A heap of tuples ordered by distance'],

  // Backtracking
  [78, 'Subsets', 'subsets', M, 'backtracking', 'The include-or-exclude decision tree'],
  [46, 'Permutations', 'permutations', M, 'backtracking', 'Choose from what is left, then undo'],
  [39, 'Combination Sum', 'combination-sum', M, 'backtracking', 'Reusing a candidate, and a start index to avoid repeats'],
  [22, 'Generate Parentheses', 'generate-parentheses', M, 'backtracking', 'Only making choices that keep the string valid'],
  [79, 'Word Search', 'word-search', M, 'backtracking', 'Backtracking on a grid with visited marking'],

  // Graphs
  [733, 'Flood Fill', 'flood-fill', E, 'graphs', 'Grid depth-first search, your first graph traversal'],
  [200, 'Number of Islands', 'number-of-islands', M, 'graphs', 'Counting connected components in a grid'],
  [695, 'Max Area of Island', 'max-area-of-island', M, 'graphs', 'A depth-first search that returns a size'],
  [994, 'Rotting Oranges', 'rotting-oranges', M, 'graphs', 'Breadth-first from many sources, one level per minute'],
  [133, 'Clone Graph', 'clone-graph', M, 'graphs', 'An old-node to new-node dict while traversing'],
  [207, 'Course Schedule', 'course-schedule', M, 'graphs', 'Cycle detection in a directed graph'],

  // Dynamic Programming
  [70, 'Climbing Stairs', 'climbing-stairs', E, 'dp', 'The smallest DP: each answer comes from the two before it'],
  [746, 'Min Cost Climbing Stairs', 'min-cost-climbing-stairs', E, 'dp', 'Choosing the cheaper of two previous states'],
  [198, 'House Robber', 'house-robber', M, 'dp', 'Take it or skip it'],
  [322, 'Coin Change', 'coin-change', M, 'dp', 'Fewest items to reach a total, with unlimited reuse'],
  [300, 'Longest Increasing Subsequence', 'longest-increasing-subsequence', M, 'dp', 'When dp[i] depends on every earlier index'],
  [62, 'Unique Paths', 'unique-paths', M, 'dp', 'Your first 2D table'],
  [139, 'Word Break', 'word-break', M, 'dp', 'DP over the prefixes of a string'],
  [1143, 'Longest Common Subsequence', 'longest-common-subsequence', M, 'dp', 'The classic two-string table'],
  [5, 'Longest Palindromic Substring', 'longest-palindromic-substring', M, 'dp', 'Expanding around each centre'],

  // Greedy & Intervals
  [55, 'Jump Game', 'jump-game', M, 'greedy', 'Tracking the farthest reachable index'],
  [56, 'Merge Intervals', 'merge-intervals', M, 'greedy', 'Sort by start, then extend or append'],
  [57, 'Insert Interval', 'insert-interval', M, 'greedy', 'Three phases: before, overlapping, after'],
  [435, 'Non-overlapping Intervals', 'non-overlapping-intervals', M, 'greedy', 'Sort by end and keep whichever finishes first'],

  // Bits & Math
  [136, 'Single Number', 'single-number', E, 'bits', 'XOR cancels pairs'],
  [268, 'Missing Number', 'missing-number', E, 'bits', 'XOR, or the sum formula'],
  [191, 'Number of 1 Bits', 'number-of-1-bits', E, 'bits', 'n & (n - 1) removes the lowest set bit'],
];

const STRETCH = [
  [36, 'Valid Sudoku', 'valid-sudoku', M, 'arrays', 'Sets keyed by row, column and box'],
  [54, 'Spiral Matrix', 'spiral-matrix', M, 'arrays', 'Shrinking boundaries on a grid'],
  [48, 'Rotate Image', 'rotate-image', M, 'arrays', 'Transpose, then reverse each row, in place'],
  [42, 'Trapping Rain Water', 'trapping-rain-water', H, 'two-pointers', 'Water level is set by the lower of the two side maximums'],
  [76, 'Minimum Window Substring', 'minimum-window-substring', H, 'sliding-window', 'A variable window with need and have counts'],
  [394, 'Decode String', 'decode-string', M, 'stack', 'A stack of (count, partial string) pairs'],
  [981, 'Time Based Key-Value Store', 'time-based-key-value-store', M, 'binary-search', 'Binary search inside a dict of lists'],
  [138, 'Copy List with Random Pointer', 'copy-list-with-random-pointer', M, 'linked-list', 'An old-node to new-node map'],
  [287, 'Find the Duplicate Number', 'find-the-duplicate-number', M, 'linked-list', 'Cycle detection on array indexes'],
  [23, 'Merge k Sorted Lists', 'merge-k-sorted-lists', H, 'linked-list', 'A heap of list heads, or divide and conquer'],
  [105, 'Construct Binary Tree from Preorder and Inorder Traversal', 'construct-binary-tree-from-preorder-and-inorder-traversal', M, 'trees', 'Root from preorder, split by inorder'],
  [236, 'Lowest Common Ancestor of a Binary Tree', 'lowest-common-ancestor-of-a-binary-tree', M, 'trees', 'Returning what each subtree found'],
  [124, 'Binary Tree Maximum Path Sum', 'binary-tree-maximum-path-sum', H, 'trees', 'The diameter idea, with values and negatives'],
  [208, 'Implement Trie (Prefix Tree)', 'implement-trie-prefix-tree', M, 'trees', 'Nested dicts for prefix lookup'],
  [621, 'Task Scheduler', 'task-scheduler', M, 'heap', 'Greedy with a max-heap and a cooldown queue'],
  [295, 'Find Median from Data Stream', 'find-median-from-data-stream', H, 'heap', 'Two heaps that balance around the middle'],
  [17, 'Letter Combinations of a Phone Number', 'letter-combinations-of-a-phone-number', M, 'backtracking', 'One choice per digit'],
  [90, 'Subsets II', 'subsets-ii', M, 'backtracking', 'Skipping duplicates at the same depth'],
  [547, 'Number of Provinces', 'number-of-provinces', M, 'graphs', 'Components from an adjacency matrix'],
  [210, 'Course Schedule II', 'course-schedule-ii', M, 'graphs', 'Producing a topological order'],
  [417, 'Pacific Atlantic Water Flow', 'pacific-atlantic-water-flow', M, 'graphs', 'Searching backwards from the borders'],
  [684, 'Redundant Connection', 'redundant-connection', M, 'graphs', 'Union-Find'],
  [743, 'Network Delay Time', 'network-delay-time', M, 'graphs', 'Dijkstra with a heap'],
  [213, 'House Robber II', 'house-robber-ii', M, 'dp', 'Circular input solved as two linear cases'],
  [91, 'Decode Ways', 'decode-ways', M, 'dp', 'Counting ways with one- and two-character steps'],
  [152, 'Maximum Product Subarray', 'maximum-product-subarray', M, 'dp', 'Tracking both the max and the min so far'],
  [416, 'Partition Equal Subset Sum', 'partition-equal-subset-sum', M, 'dp', '0/1 knapsack as a set of reachable sums'],
  [72, 'Edit Distance', 'edit-distance', M, 'dp', 'Two-string DP with three operations'],
  [45, 'Jump Game II', 'jump-game-ii', M, 'greedy', 'Breadth-first levels over a 1D array'],
  [134, 'Gas Station', 'gas-station', M, 'greedy', 'Resetting the start when the tank goes negative'],
];

const toProblem = (stretch) => ([id, title, slug, diff, topic, focus]) => ({
  id, title, slug, diff, topic, focus, stretch,
  url: `https://leetcode.com/problems/${slug}/`,
});

export const PROBLEMS = [...CORE.map(toProblem(false)), ...STRETCH.map(toProblem(true))];

export const CORE_COUNT = CORE.length;
export const DIFFICULTIES = [E, M, H];

export const topicById = new Map(TOPICS.map((t) => [t.id, t]));
export const problemById = new Map(PROBLEMS.map((p) => [p.id, p]));
