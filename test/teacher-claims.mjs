// The sentences the checker is tested on. One per line, so it is easy to add the next one that ever slips through.
const lines = (s) =>
  s
    .trim()
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('//'));

export const TRUE = lines(`
3 tens and 14 ones is 44
3 tens and 14 ones make 44
44 is 3 tens and 14 ones
half past 2 is 2:30
Half past two is 2:30.
1/2 of 8 is 4
Half of 8 is 4.
One half of 8 is 4.
8 is 3 more than 5
5 is 3 less than 8
3 more than 5 is 8
3 less than 8 is 5
4 groups of 6 is 24
4 equal groups of 6 make 24
4 groups with 6 in each is 24
4 bags with 6 cookies in each is 24 cookies
4 bags, each with 6 cookies, makes 24 cookies
Four groups of six is twenty-four.
7 + 5 = 12
7 plus 5 is 12
7 plus 5 makes 12
7 plus 5 equals 12
7 plus 5 gives you 12
7 and 5 is 12
7 and 5 make 12
7 and 5 more is 12
Add 7 and 5 to get 12.
Add 7 and 5 and you get 12.
12 is 7 plus 5
12 = 7 + 5
The sum of 7 and 5 is 12.
seven plus five is twelve
8 + 5 = 8 + 2 + 3 = 13
8 + 5 is the same as 10 + 3
8 plus 5 is the same as 8 plus 2 plus 3, which is 13
Yes! 8 plus 5 is 13, because 8 plus 2 is 10 and 10 plus 3 is 13.
10 take away 3 is 7
10 take away 3 leaves 7
10 minus 3 leaves you with 7
Take 3 from 10 and you get 7.
Take away 3 from 10 and 7 is left. 10 minus 3 is 7.
3 from 10 is 7
The difference between 10 and 3 is 7.
52 - 27 = 25
52 minus 27 is 25
3 times 4 is 12
3 x 4 = 12
3 × 40 = 120
3 rows of 4 make 12
3 times as many as 4 is 12
Twice 6 is 12.
Double 6 is 12.
Double 6 plus 1 is 13.
6 × 7 = 6 × 5 + 6 × 2 = 42
12 shared by 3 is 4 each
12 cookies shared by 3 friends is 4 cookies each
12 divided by 3 is 4
12 split into 3 equal groups is 4 in each group
Share 12 between 3 and each one gets 4.
13 ÷ 4 = 3 R1
13 divided by 4 is 3 with 1 left over
13 divided by 4 is 3 remainder 1
47 has 4 tens and 7 ones
47 has 4 tens
47 is 4 tens and 7 ones
The 4 in 47 is worth 40.
The 4 in 47 means 4 tens.
The 3 in 352 stands for 300.
130 has 13 tens
2 hundreds, 3 tens and 5 ones is 235
two hundred thirty-five is 2 hundreds 3 tens and 5 ones
10 tens is 100
Ten ones make one ten.
Trade ten ones for one ten.
Trade 10 pennies for 1 dime.
47 rounds to 50
47 rounds up to 50
43 rounded to the nearest ten is 40
362 rounds to 400
47 is closer to 50 than to 40
8 needs 2 more to make 10
8 needs 2 to get to 10
6 and 4 are friends of 10
6 and 4 are ten friends
7 is an odd number
8 is even
4 and 6 are even
7 is not even
11 is a prime number
15 is a multiple of 5
4 is a factor of 12
quarter to 4 is 3:45
A quarter past 6 is 6:15.
10 minutes past 4 is 4:10
15 minutes after 3:50 is 4:05
3:50 plus 15 minutes is 4:05
From 3:00 to 3:45 is 45 minutes.
60 minutes is 1 hour
An hour is 60 minutes.
An hour has 60 minutes.
There are 24 hours in a day.
2 weeks is 14 days
Half an hour is 30 minutes.
1 hour and 15 minutes is 75 minutes
3 o'clock plus 2 hours is 5 o'clock
A quarter and a dime is 35 cents.
2 quarters and a dime make 60 cents
4 quarters make a dollar
3 dimes is 30 cents
$1.25 is 125 cents
$1.25 + $0.75 = $2.00
5 nickels are 25 cents
A dime is worth 10 cents.
A dollar is 100 pennies.
25¢ + 10¢ = 35¢
12 inches is 1 foot
A foot has 12 inches.
There are 12 inches in a foot.
3 feet make a yard
3 feet and 6 inches is 42 inches
100 centimeters is a meter
1 kilogram is 1000 grams
4 cups is 1 quart
1/2 is the same as 2/4
1/2 and 2/4 are the same
1/2 equals 3/6
3/4 is bigger than 1/2
Three fourths is more than one half.
1/8 is smaller than 1/3
2/3 < 3/4
Two halves make a whole.
4 fourths is 1 whole
1/4 + 2/4 = 3/4
1/2 + 1/3 = 5/6
One fourth plus two fourths is three fourths.
1 1/2 is three halves
Two and a half plus one half is 3.
3/4 of 12 is 9
1/2 × 1/2 = 1/4
½ + ¼ = ¾
0.3 is 3 tenths
0.5 is one half
2.5 plus 1.5 is 4
0.25 + 0.5 = 0.75
0.7 is bigger than 0.65
50% of 8 is 4
Start at 8. Hop 2 to get to 10. Hop 3 more to land on 13.
Start at 8. Hop 5 and you land on 13.
Start at 13. Hop back 3 to 10. Then hop back 2 more to land on 8.
Count by 5s: 5, 10, 15, 20.
Count by tens: 10, 20, 30, 40.
Count on: 8, 9, 10, 11.
Skip count by 3: 3, 6, 9, 12.
A triangle has 3 sides.
2 triangles have 6 sides
An octagon has 8 sides.
A cube has 6 faces.
A spider has 8 legs.
3 dogs have 12 legs
7 plus 5. That makes 12!
8 is bigger than 5 and 3 is smaller than 5
7 > 5
5 < 7
9 is not bigger than 9
7 comes right after 6
7 is between 5 and 10
There are 3 fours in 12.
A 3 by 4 rectangle has an area of 12.
A 3 by 4 rectangle has a perimeter of 14.
Break 5 into 2 and 3.
Break the 5 into 2 and 3. Then 8 plus 2 is 10.
one hundred and five is 105
twenty-three plus 4 is 27
99 + 1 = 100
1,200 + 300 = 1,500
25 is halfway between 20 and 30
The big hand on the 3 means 15 minutes.
Each nest has 3 eggs, so 4 nests have 12 eggs.
Did you know 7 plus 5 is 12?
0 plus 9 is 9
100 is 10 times as big as 10
Wow! 8 needs 2 more to make 10. So 5 breaks into 2 and 3.
You start with 8 blocks and get 5 more, so 8 plus 5 is 13 blocks.
3 rows of 4 is the same as 4 + 4 + 4. That is 12!
Look: 4 + 4 = 8, and 8 + 4 = 12.
Two groups of 5 make 10, and three groups of 5 make 15.
If 6 plus 6 is 12, then 6 plus 7 is one more. 6 plus 7 is 13.
10 plus 3 is 13, so 9 plus 4 is 13 too.
The whole is 10 and one part is 6, so 10 minus 6 is 4.
52 is 5 tens and 2 ones. Trade one ten for ten ones.
4 tens and 12 ones is still 52.
12 minus 7 is 5 and 40 minus 20 is 20. 20 plus 5 is 25.
1/3 is bigger than 1/4, since 3 pieces is fewer than 4 pieces.
2/4 is equal to 1/2 because 2 is half of 4.
Half past 2 is the same as 2:30.
The short hand is past 2, and the long hand is on 6. The big hand on 6 means 30 minutes.
5, 10, 15, 20: that is 4 nickels. 4 nickels is 20 cents.
A quarter is 25 cents, and two more dimes is 20 cents. 25 plus 20 is 45.
3 fourths is 1 fourth and 1 fourth and 1 fourth.
6 times 7 is 42 because 6 times 6 is 36 and 36 plus 6 is 42.
24 shared by 4 is 6, because 4 times 6 is 24.
Ten hundreds is one thousand.
2.3 is bigger than 2.25 because 3 tenths is more than 2 tenths.
A 5 by 2 rectangle covers 10 squares.
7 take away 7 is 0.
14 is 10 and 4.
Fill the ten first: 9 plus 1 is 10. Then 10 plus 5 is 15.
18 is 9 plus 9, and 9 plus 9 is double 9.
10 is 7 and 3
90 degrees and 90 degrees is 180 degrees.
2 thirds of 9 is 6
500 + 60 + 2 = 562
Start with the 8. It needs 2 more to make ten.
11 and 8 is 19. 19 twelfths.
7 times 7 is 49. So the answer is 7.
4 and 10 is 14. Two times that is 28.
Share 16 into 2 equal groups. 8 in each.
869 is about 900, so 900 plus 500 is 1400.
4 layers of 16 is 64.
Ten to the power 4 is 10,000.
The factors of 20 are 1, 2, 4, 5, 10, 20.
4, 7, 4, 7. That is 22.
`);

export const FALSE = lines(`
3 tens and 14 ones is 314
3 tens and 14 ones is 34
half past 2 is 2:50
half past 2 is 3:30
1/2 of 8 is 5
1/2 of 8 is 16
8 is 3 more than 6
8 is 3 less than 5
4 groups of 6 is 10
4 groups of 6 make 20
4 bags with 6 cookies in each is 10 cookies
Four groups of six is twenty-six.
7 + 5 = 13
7 plus 5 is 13
7 and 5 make 13
7 and 5 more is 11
Add 7 and 5 to get 13.
13 is 7 plus 5
The sum of 7 and 5 is 2.
seven plus five is thirteen
8 + 5 = 8 + 3 + 3 = 13
8 + 5 is the same as 10 + 5
8 plus 5 is the same as 8 plus 2 plus 3, which is 14
Yes! 8 plus 5 is 13, because 8 plus 2 is 11.
10 take away 3 leaves 6
Take 3 from 10 and you get 13.
3 from 10 is 6
The difference between 10 and 3 is 13.
52 - 27 = 35
52 minus 27 is 35
3 times 4 is 7
3 x 4 = 14
3 rows of 4 make 7
Double 6 is 8.
Half of 9 is 4.
12 shared by 3 is 3 each
12 cookies shared by 3 friends is 5 cookies each
12 divided by 3 is 36
13 ÷ 4 = 3 R2
13 divided by 4 is 2 with 1 left over
13 divided by 4 is 2 with 5 left over
47 has 7 tens and 4 ones
47 has 5 tens
The 4 in 47 is worth 4.
The 3 in 352 stands for 30.
2 hundreds, 3 tens and 5 ones is 253
10 tens is 1000
Trade ten ones for one hundred.
Trade 10 pennies for 1 nickel.
47 rounds to 40
43 rounded to the nearest ten is 50
47 is closer to 40 than to 50
8 needs 3 more to make 10
6 and 5 are friends of 10
7 is an even number
8 is odd
4 and 7 are even
9 is a prime number
14 is a multiple of 5
5 is a factor of 12
quarter to 4 is 4:15
quarter to 4 is 4:45
10 minutes past 4 is 4:20
15 minutes after 3:50 is 3:65
15 minutes after 3:50 is 4:15
From 3:00 to 3:45 is 35 minutes.
60 minutes is 2 hours
An hour is 100 minutes.
There are 12 hours in a day.
2 weeks is 12 days
A quarter and a dime is 30 cents.
A quarter and a dime is 15 cents.
4 quarters make 2 dollars
3 dimes is 15 cents
$1.25 is 25 cents
$1.25 + $0.75 = $1.90
A nickel is worth 10 cents.
12 inches is 1 yard
A foot has 10 inches.
3 feet and 6 inches is 36 inches
1/2 is the same as 2/3
1/2 and 3/4 are the same
1/3 is bigger than 1/2
1/8 is bigger than 1/3 because 8 is bigger than 3
2/3 > 3/4
Two thirds make a whole.
1/4 + 2/4 = 3/8
1/2 + 1/3 = 2/5
1 1/2 is two halves
3/4 of 12 is 8
1/2 × 1/2 = 1
0.3 is 3 hundredths
0.5 is one fifth
0.65 is bigger than 0.7
2.5 plus 1.5 is 3.10
Start at 8. Hop 2 to get to 11.
Start at 8. Hop 5 and you land on 12.
Start at 13. Hop back 3 to 11.
Count by 5s: 5, 10, 20, 25.
Count on: 8, 9, 11, 12.
Skip count by 3: 3, 6, 8, 11.
A triangle has 4 sides.
A hexagon has 5 sides.
A cube has 8 faces.
A spider has 6 legs.
3 dogs have 9 legs
7 plus 5. That makes 11!
5 > 7
7 is smaller than 5
9 is bigger than 9
7 comes right after 5
7 is between 8 and 10
There are 4 fours in 12.
A 3 by 4 rectangle has an area of 14.
A 3 by 4 rectangle has a perimeter of 12.
Break 5 into 2 and 4.
one hundred and five is 150
twenty-three plus 4 is 63
99 + 1 = 910
24 is halfway between 20 and 30
The big hand on the 3 means 3 minutes.
Each nest has 3 eggs, so 4 nests have 7 eggs.
Did you know 7 plus 5 is 11?
So 7 plus 5 is 13, right?
6/0 is 6
It is 14:75 now.
7 plus 5 is not 12
Wow! 8 needs 2 more to make 10. So 5 breaks into 2 and 4.
3 rows of 4 is the same as 4 + 4 + 4. That is 16!
Look: 4 + 4 = 8, and 8 + 4 = 14.
Two groups of 5 make 10, and three groups of 5 make 25.
10 plus 3 is 13, so 9 plus 4 is 14 too.
52 is 5 tens and 2 ones. Trade one ten for one hundred.
4 tens and 12 ones is still 62.
12 minus 7 is 5 and 40 minus 20 is 30.
12 minus 7 is 6 and 40 minus 20 is 20.
2/4 is equal to 1/2 because 2 is half of 3.
Half past 2 is the same as 2:15.
4 nickels is 40 cents.
24 shared by 4 is 6, because 4 times 6 is 28.
2.3 is smaller than 2.25
A 5 by 2 rectangle covers 7 squares.
7 take away 7 is 7.
14 is 10 and 5.
Fill the ten first: 9 plus 1 is 10. Then 10 plus 5 is 14.
Then 7 plus 6 makes 14 cookies for Blip.
7 plus 5 gives Blip 13 cookies.
500 + 60 + 2 = 5602
Forty-two take away seven is thirty-six.
3/5 of 10 is 5
$5.00 - $1.75 = $4.25
2:15 plus 30 minutes is 3:45
Start with the 8. It needs 3 more to make ten.
11 and 8 is 19. 20 twelfths.
4 and 10 is 14. Two times that is 24.
Share 16 into 2 equal groups. 9 in each.
538 is about 501.
4 layers of 16 is 60.
Ten to the power 4 is 1,000.
The factors of 20 are 1, 2, 4, 10, 20.
One side is 17. So the other side is 18 too.
Move 2 from the 39 to the 48. Now it is a friendly 51.
4, 7, 4, 7. That is 21.
5, 10, 15, 25.
`);

// Ordinary teacher talk. The checker must not cry wolf: nothing here is wrong.
export const CALM = lines(`
You did not give up. That is how brains grow!
Look at the orange dots. Can you fill the ten frame?
What is 8 plus 2?
How many are there in all?
Is 3/8 bigger than 1/2?
There are 3 cats and 4 dogs.
Blip has 5 cookies and 2 very big burps.
Sammy has 6 whales. 3 more swim up to say hi.
I ate 7 numbers for lunch and now I feel full.
One more try! You are so close.
Which one is bigger?
Let me show you one way to think about it.
First, find the biggest number.
What would you like to try first, 1 or 2?
A dragon hides 4 eggs in each nest. There are 3 nests.
The first hop is the hardest one.
Give me 5 seconds to burp!
Blip lost 2 socks at the beach.
Put 3 blue blocks next to the red ones.
Can you show me 14 with tens and ones?
That was 1 giant burp!
If you have 8 and you need 13, how far is it?
I have 2 ideas for you.
There are 12 cookies in all and 3 friends.
Tell me how you got it.
The team scored 3 goals before lunch and 2 goals after lunch.
How many tens are hiding in 47?
Slide the bar until both sides match.
Hmm, what comes after 9?
Think of the big number first, then count on.
I love how you used the picture. What do you see now?
You tried 2 ways. That is real math thinking.
Burp! My tummy just did a happy flip.
Drag the hand until the clock says half past 2.
There are 24 kids and 4 teams.
Here comes a big one. Ready? What is 6 times 7?
Blip thinks 1/8 is a giant piece. Is he right?
Your 3 tens are ready. Where do the ones go?
A hen sits on 6 eggs. Then 2 eggs crack open!
Say the big number in your head. Now count on 5 more.
Try 10 first.
It takes 2 burps to scare a dragon and 3 to scare a whale.
`);
