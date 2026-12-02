# Demo data for dark-mode development. Idempotent: safe to re-run.
# Run with:  deploy/k3s/seed.sh      (pipes this file into `rails runner -`)
#
# Every user below has the password PASSWORD. Hard-coded on purpose.
PASSWORD = "darkmode123"
account = Account.default
now = Time.zone.now

def step(name)
  yield
  puts "ok   #{name}"
rescue => e
  puts "FAIL #{name}: #{e.class}: #{e.message.lines.first&.strip}"
  puts e.backtrace.first(3).map { |l| "       #{l}" }
end

def find_or_make_user(account, name, email, password)
  existing = account.pseudonyms.active.by_unique_id(email).first
  return existing.user if existing

  user = User.create!(name:)
  user.register!
  Pseudonym.create!(account:, user:, unique_id: email, password:, password_confirmation: password)
  user.communication_channels.create!(path: email, path_type: "email") { |cc| cc.workflow_state = "active" }
  user
end

users = {}
step("users") do
  {
    teacher: ["Terry Teacher", "teacher@example.com"],
    ta: ["Tess TA", "ta@example.com"],
    designer: ["Dana Designer", "designer@example.com"],
    observer: ["Olive Observer", "observer@example.com"],
    sam: ["Sam Student", "student@example.com"],
    alex: ["Alex Adams", "alex@example.com"],
    jordan: ["Jordan Lee", "jordan@example.com"],
    riley: ["Riley Chen", "riley@example.com"],
    casey: ["Casey Brooks", "casey@example.com"]
  }.each { |key, (name, email)| users[key] = find_or_make_user(account, name, email, PASSWORD) }
end
teacher, ta, designer, observer, sam = users.values_at(:teacher, :ta, :designer, :observer, :sam)
students = users.values_at(:sam, :alex, :jordan, :riley, :casey)

def find_or_make_course(account, code, name)
  course = account.courses.where(course_code: code).first
  return course if course

  account.courses.create!(name:, course_code: code)
end

def lorem(n = 2)
  paras = [
    "Lorem ipsum dolor sit amet, <strong>consectetur adipiscing</strong> elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    "Ut enim ad minim veniam, quis nostrud <a href=\"https://example.com\">exercitation ullamco</a> laboris nisi ut aliquip ex ea commodo consequat.",
    "Duis aute irure dolor in <em>reprehenderit</em> in voluptate velit esse cillum dolore eu fugiat nulla pariatur."
  ]
  paras.first(n).map { |p| "<p>#{p}</p>" }.join
end

syllabus = <<~HTML
  <h2>Welcome</h2>
  #{lorem(2)}
  <table border="1" cellpadding="6"><thead><tr><th>Week</th><th>Topic</th><th>Due</th></tr></thead>
  <tbody><tr><td>1</td><td>Colour and contrast</td><td>Essay</td></tr>
  <tr><td>2</td><td>Typography</td><td>Quiz</td></tr></tbody></table>
  <blockquote>A quoted block, to check borders and backgrounds.</blockquote>
  <pre><code>const theme = { background: '#111', text: '#eee' }</code></pre>
  <ul><li>List item one</li><li>List item two</li></ul>
HTML

main = nil
step("course: Intro to Dark Mode 101") do
  main = find_or_make_course(account, "DARK101", "Intro to Dark Mode 101")
  main.update!(syllabus_body: syllabus)
  main.offer! unless main.available?
  main.enroll_teacher(teacher, enrollment_state: "active")
  main.enroll_ta(ta, enrollment_state: "active")
  main.enroll_designer(designer, enrollment_state: "active") if main.respond_to?(:enroll_designer)
  students.each { |s| main.enroll_student(s, enrollment_state: "active") }
  main.enroll_user(observer, "ObserverEnrollment", enrollment_state: "active", associated_user_id: sam.id)
end

studio = nil
step("course: Design Studio 200") do
  studio = find_or_make_course(account, "DESIGN200", "Design Studio 200")
  studio.update!(syllabus_body: "<h3>Studio course</h3>#{lorem(3)}")
  studio.offer! unless studio.available?
  studio.enroll_teacher(teacher, enrollment_state: "active")
  [sam, users[:alex], users[:jordan]].each { |s| studio.enroll_student(s, enrollment_state: "active") }
end

step("course: Draft Course (unpublished)") do
  draft = find_or_make_course(account, "DRAFT300", "Draft Course (unpublished)")
  draft.enroll_teacher(teacher, enrollment_state: "active")
end

def find_or_make_assignment(course, title, attrs)
  course.assignments.where(title:).first || course.assignments.create!(attrs.merge(title:, workflow_state: "published"))
end

assignments = {}
step("assignments (main course)") do
  assignments[:essay] = find_or_make_assignment(main, "Essay: Why dark mode?", points_possible: 20, due_at: now - 7.days,
                                                submission_types: "online_text_entry", description: lorem(2))
  assignments[:upload] = find_or_make_assignment(main, "Design mockup upload", points_possible: 50, due_at: now + 3.days,
                                                 submission_types: "online_upload", description: lorem(1))
  assignments[:url] = find_or_make_assignment(main, "Share a reference site", points_possible: 5, due_at: now + 10.days,
                                              submission_types: "online_url", description: lorem(1))
  assignments[:past_due] = find_or_make_assignment(main, "Contrast audit (past due, nobody submitted)", points_possible: 10,
                                                   due_at: now - 2.days, submission_types: "online_text_entry")
  assignments[:no_sub] = find_or_make_assignment(main, "In-class participation", points_possible: 10, due_at: now + 14.days,
                                                 submission_types: "none")
  assignments[:no_due] = find_or_make_assignment(main, "Extra credit (no due date)", points_possible: 5,
                                                 submission_types: "online_text_entry")
  assignments[:studio1] = find_or_make_assignment(studio, "Studio critique", points_possible: 30, due_at: now + 5.days,
                                                  submission_types: "online_text_entry", description: lorem(2))
end

step("submissions + grades") do
  essay = assignments[:essay]
  {sam: 17, alex: 20, jordan: 12, riley: nil, casey: 8}.each do |key, score|
    student = users[key]
    next if essay.submissions.where(user: student).where.not(workflow_state: "unsubmitted").exists?
    next if score.nil? # Riley: missing

    essay.submit_homework(student, submission_type: "online_text_entry", body: "<p>My essay about dark mode. #{key}.</p>")
    essay.grade_student(student, grader: teacher, score:)
  end
  sub = essay.submissions.find_by(user: sam)
  sub.add_comment(author: teacher, comment: "Nice work, Sam. Watch your contrast ratios in the second section.") if sub && sub.submission_comments.empty?
  # Sam submitted but is not graded here -> "submitted, awaiting grade" state
  url = assignments[:url]
  url.submit_homework(sam, submission_type: "online_url", url: "https://example.com/dark") unless url.submissions.where(user: sam).where.not(workflow_state: "unsubmitted").exists?
end

step("rubric on essay") do
  essay = assignments[:essay]
  next if essay.rubric_association

  data = [
    {id: "crit_1", description: "Argument", long_description: "Clear thesis and support", points: 10, criterion_use_range: false,
     ratings: [{id: "r1a", description: "Excellent", long_description: "", points: 10}, {id: "r1b", description: "Fair", long_description: "", points: 5},
               {id: "r1c", description: "Missing", long_description: "", points: 0}]},
    {id: "crit_2", description: "Writing quality", long_description: "Grammar and style", points: 10, criterion_use_range: false,
     ratings: [{id: "r2a", description: "Excellent", long_description: "", points: 10}, {id: "r2b", description: "Fair", long_description: "", points: 5},
               {id: "r2c", description: "Poor", long_description: "", points: 0}]}
  ]
  rubric = Rubric.new(context: main, title: "Essay rubric", user: teacher)
  rubric.data = data
  rubric.save!
  RubricAssociation.create!(rubric:, context: main, association_object: essay, purpose: "grading", use_for_grading: true, title: "Essay rubric")
end

step("quiz") do
  next if main.quizzes.where(title: "Colour theory quiz").exists?

  quiz = main.quizzes.create!(title: "Colour theory quiz", description: lorem(1), quiz_type: "assignment", points_possible: 4, due_at: now + 6.days)
  [["Which ratio is the WCAG AA minimum for body text?", %w[4.5:1 3:1 2:1 7:1]],
   ["Pure black on pure white is...", ["Maximum contrast", "Low contrast", "Invalid", "Only for print"]]].each_with_index do |(q, answers), i|
    quiz.quiz_questions.create!(question_data: {
      question_name: "Question #{i + 1}", question_text: q, question_type: "multiple_choice_question", points_possible: 2,
      answers: answers.each_with_index.map { |a, idx| {text: a, weight: idx.zero? ? 100 : 0} }
    })
  end
  quiz.generate_quiz_data
  quiz.workflow_state = "available"
  quiz.published_at = now
  quiz.save!
end

step("graded discussion + replies") do
  title = "Discussion: favourite dark UIs"
  next if main.discussion_topics.where(title:).exists?

  topic = main.discussion_topics.build(title:, message: lorem(1), user: teacher)
  topic.assignment = main.assignments.build(title:, points_possible: 10, due_at: now + 8.days, submission_types: "discussion_topic", workflow_state: "published")
  topic.save!
  e1 = topic.discussion_entries.create!(message: "<p>I love GitHub's dark dimmed theme.</p>", user: sam)
  topic.discussion_entries.create!(message: "<p>Agreed, the dimmed variant is easier on the eyes.</p>", user: users[:alex], parent_entry: e1)
  topic.discussion_entries.create!(message: "<p>Spotify, mostly for the album art.</p>", user: users[:jordan])
end

step("ungraded discussion") do
  title = "Introduce yourself"
  next if main.discussion_topics.where(title:).exists?

  main.discussion_topics.create!(title:, message: lorem(1), user: teacher)
end

step("announcements") do
  next if main.announcements.exists?

  main.announcements.create!(title: "Welcome to the course", message: lorem(2), user: teacher)
  main.announcements.create!(title: "Reminder: essay feedback is out", message: lorem(1), user: teacher)
end

step("pages") do
  next if main.wiki_pages.where(title: "Course overview").exists?

  front = main.wiki_pages.create!(title: "Course overview", body: syllabus, user: teacher, workflow_state: "active")
  front.set_as_front_page!
  main.wiki_pages.create!(title: "Colour reference", body: "<h2>Palette</h2>#{lorem(2)}", user: teacher, workflow_state: "active")
end

step("modules") do
  next if main.context_modules.exists?

  m1 = main.context_modules.create!(name: "Week 1: Foundations")
  m1.add_item(type: "wiki_page", id: main.wiki_pages.find_by(title: "Course overview").id)
  m1.add_item(type: "assignment", id: assignments[:essay].id)
  m1.add_item(type: "context_module_sub_header", title: "Optional reading")
  m1.add_item(type: "external_url", title: "WCAG contrast guide", url: "https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html")
  m2 = main.context_modules.create!(name: "Week 2: Practice")
  m2.add_item(type: "assignment", id: assignments[:upload].id)
  m2.add_item(type: "quiz", id: main.quizzes.find_by(title: "Colour theory quiz").id)
  m2.add_item(type: "discussion_topic", id: main.discussion_topics.find_by(title: "Introduce yourself").id)
  m3 = main.context_modules.create!(name: "Week 3 (unpublished)")
  m3.workflow_state = "unpublished"
  m3.save!
end

step("calendar events") do
  next if main.calendar_events.exists?

  main.calendar_events.create!(title: "Live critique session", start_at: now + 2.days, end_at: now + 2.days + 1.hour)
  main.calendar_events.create!(title: "Guest lecture", start_at: now + 9.days, end_at: now + 9.days + 90.minutes)
end

step("studio course content") do
  next if studio.wiki_pages.exists?

  studio.wiki_pages.create!(title: "Studio rules", body: lorem(2), user: teacher, workflow_state: "active").set_as_front_page!
  studio.announcements.create!(title: "Studio opens Monday", message: lorem(1), user: teacher)
end

puts
puts "Seeded. Password for every user: #{PASSWORD}"
{teacher:, ta:, designer:, observer:, student: sam}.each { |role, u| puts "  #{role.to_s.ljust(9)} #{u.pseudonyms.first.unique_id}" }
