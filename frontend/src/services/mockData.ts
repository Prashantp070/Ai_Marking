export interface MockQuestionPaper {
  id: string
  subject: string
  exam_name: string
  created_at: string
  total_marks: number
  questions: {
    id: string
    text: string
    marks: number
    ref_answer: string
  }[]
}

export interface MockEvaluationDetail {
  id: string
  question: string
  reference_answer: string | null
  max_marks: number
  student_answer: string
  similarity_score: number
  marks_obtained: number
}

export interface MockEvaluationResult {
  id: string
  student_name: string
  paper_id: string
  exam_name: string
  subject: string
  total_marks: number
  max_marks: number
  created_at: string
  status: 'Completed' | 'Pending' | 'Processing' | 'Failed'
  details?: MockEvaluationDetail[]
}

export interface MockActivity {
  id: string
  title: string
  time: string
  type: 'upload' | 'eval_start' | 'eval_end' | 'grades' | 'report'
}

class MockDatabase {
  papers: MockQuestionPaper[] = []
  evaluations: MockEvaluationResult[] = []
  activities: MockActivity[] = []
  teachers: any[] = []
  subjects: any[] = []
  settings = {
    minSimilarity: 0.6,
    defaultModel: 'gemini-1.5-pro',
    autoApproveThreshold: 0.85,
    gradingRubric: 'detailed',
    notificationsEnabled: true
  }

  constructor() {
    this.loadFromStorage()
    // Force reseed if empty or missing the standard demo blueprint to wipe out legacy properties
    if (this.papers.length === 0 || !this.papers.some(p => p.id === 'paper-1')) {
      this.initSeedData()
    }
  }

  private loadFromStorage() {
    try {
      const savedPapers = localStorage.getItem('mock_papers')
      const savedEvals = localStorage.getItem('mock_evals')
      const savedActs = localStorage.getItem('mock_activities')
      const savedSettings = localStorage.getItem('mock_settings')
      const savedTeachers = localStorage.getItem('mock_teachers')
      const savedSubjects = localStorage.getItem('mock_subjects')

      this.papers = savedPapers ? (JSON.parse(savedPapers) || []) : []
      this.evaluations = savedEvals ? (JSON.parse(savedEvals) || []) : []
      this.activities = savedActs ? (JSON.parse(savedActs) || []) : []
      this.teachers = savedTeachers ? (JSON.parse(savedTeachers) || []) : []
      this.subjects = savedSubjects ? (JSON.parse(savedSubjects) || []) : []
      if (savedSettings) {
        this.settings = JSON.parse(savedSettings) || this.settings
      }
    } catch (e) {
      console.error("Local storage parse failed, resetting mock database:", e)
      this.papers = []
      this.evaluations = []
      this.activities = []
      this.teachers = []
      this.subjects = []
    }
  }

  private saveToStorage() {
    localStorage.setItem('mock_papers', JSON.stringify(this.papers))
    localStorage.setItem('mock_evals', JSON.stringify(this.evaluations))
    localStorage.setItem('mock_activities', JSON.stringify(this.activities))
    localStorage.setItem('mock_settings', JSON.stringify(this.settings))
    localStorage.setItem('mock_teachers', JSON.stringify(this.teachers))
    localStorage.setItem('mock_subjects', JSON.stringify(this.subjects))
  }

  private initSeedData() {
    // 1. Initial papers
    this.papers = [
      {
        id: 'paper-1',
        subject: 'Computer Science',
        class_name: 'Class 10 A',
        exam_name: 'Mid-Term Exam 2024',
        created_at: new Date(Date.now() - 5 * 24 * 3600000).toISOString(),
        total_marks: 30,
        questions: [
          {
            id: 'q1',
            text: 'Explain the difference between stack and queue data structures.',
            marks: 10,
            ref_answer: 'A stack follows the LIFO (Last In First Out) principle, where elements are inserted and removed from the same end (top). Operations are push and pop. A queue follows the FIFO (First In First Out) principle, where elements are inserted at the rear (enqueue) and removed from the front (dequeue).'
          },
          {
            id: 'q2',
            text: 'What is time complexity of binary search? Explain why.',
            marks: 10,
            ref_answer: 'The time complexity of binary search is O(log n). This is because binary search divides the search space in half during each iteration. If the size of the array is n, after 1 step it is n/2, after 2 steps n/4, and after k steps n/2^k. Solving for n/2^k = 1 gives k = log2(n).'
          },
          {
            id: 'q3',
            text: 'Define Object-Oriented Programming (OOP) and its four core principles.',
            marks: 10,
            ref_answer: 'OOP is a programming paradigm based on the concept of "objects" containing data and code. The four core principles are: Encapsulation (hiding internal state), Abstraction (hiding implementation details), Inheritance (reusing code from parent classes), and Polymorphism (allowing one interface to represent multiple forms).'
          }
        ]
      },
      {
        id: 'paper-2',
        subject: 'Artificial Intelligence',
        class_name: 'Class 12 B',
        exam_name: 'Final Assessment 2025',
        created_at: new Date(Date.now() - 2 * 24 * 3600000).toISOString(),
        total_marks: 20,
        questions: [
          {
            id: 'qa1',
            text: 'What is the purpose of the activation function in a neural network?',
            marks: 10,
            ref_answer: 'An activation function introduces non-linearity into a neural network. Without it, no matter how many layers the network has, it would behave like a simple linear regression model, unable to learn complex patterns in data (like XOR, curves, etc.).'
          },
          {
            id: 'qa2',
            text: 'Compare Depth First Search (DFS) and Breadth First Search (BFS) search algorithms.',
            marks: 10,
            ref_answer: 'DFS explores as deep as possible along each branch before backtracking, using a stack (LIFO) structure, and is not guaranteed to find the shortest path. BFS explores all neighbors at the current depth before moving to the next level, uses a queue (FIFO) structure, and finds the shortest path in unweighted graphs.'
          }
        ]
      }
    ]

    // 2. Initial evaluations
    this.evaluations = [
      {
        id: 'eval-1',
        student_name: 'Alexander Wright',
        paper_id: 'paper-1',
        exam_name: 'Mid-Term Exam 2024',
        subject: 'Computer Science',
        total_marks: 25.5,
        max_marks: 30,
        created_at: new Date(Date.now() - 3 * 24 * 3600000).toISOString(),
        status: 'Completed',
        details: [
          {
            id: 'd1',
            question: 'Explain the difference between stack and queue data structures.',
            reference_answer: 'A stack follows the LIFO (Last In First Out) principle, where elements are inserted and removed from the same end (top). Operations are push and pop. A queue follows the FIFO (First In First Out) principle, where elements are inserted at the rear (enqueue) and removed from the front (dequeue).',
            max_marks: 10,
            student_answer: 'A stack works on Last In First Out (LIFO). You push items on top and pop them off. A queue works on First In First Out (FIFO). You add elements to the back and remove them from the front, like people standing in a line.',
            similarity_score: 0.92,
            marks_obtained: 9.5
          },
          {
            id: 'd2',
            question: 'What is time complexity of binary search? Explain why.',
            reference_answer: 'The time complexity of binary search is O(log n). This is because binary search divides the search space in half during each iteration. If the size of the array is n, after 1 step it is n/2, after 2 steps n/4, and after k steps n/2^k. Solving for n/2^k = 1 gives k = log2(n).',
            max_marks: 10,
            student_answer: 'Binary search is O(log n) because it splits the array in two parts every time. So if you have 8 elements, it takes 3 steps max. It is much faster than linear search which is O(n).',
            similarity_score: 0.86,
            marks_obtained: 8.5
          },
          {
            id: 'd3',
            question: 'Define Object-Oriented Programming (OOP) and its four core principles.',
            reference_answer: 'OOP is a programming paradigm based on the concept of "objects" containing data and code. The four core principles are: Encapsulation (hiding internal state), Abstraction (hiding implementation details), Inheritance (reusing code from parent classes), and Polymorphism (allowing one interface to represent multiple forms).',
            max_marks: 10,
            student_answer: 'OOP is about objects instead of functions. The pillars are Encapsulation, Abstraction, Inheritance, and Polymorphism. Encapsulation wraps data. Inheritance lets children copy parents. Polymorphism is many forms.',
            similarity_score: 0.81,
            marks_obtained: 7.5
          }
        ]
      },
      {
        id: 'eval-2',
        student_name: 'Elena Rostova',
        paper_id: 'paper-1',
        exam_name: 'Mid-Term Exam 2024',
        subject: 'Computer Science',
        total_marks: 18.0,
        max_marks: 30,
        created_at: new Date(Date.now() - 2 * 24 * 3600000).toISOString(),
        status: 'Completed',
        details: [
          {
            id: 'd4',
            question: 'Explain the difference between stack and queue data structures.',
            reference_answer: 'A stack follows the LIFO (Last In First Out) principle, where elements are inserted and removed from the same end (top). Operations are push and pop. A queue follows the FIFO (First In First Out) principle, where elements are inserted at the rear (enqueue) and removed from the front (dequeue).',
            max_marks: 10,
            student_answer: 'A stack is like a stack of plates. You put plate on top and take it from top. A queue is like a line in grocery store. First person leaves first.',
            similarity_score: 0.78,
            marks_obtained: 8.0
          },
          {
            id: 'd5',
            question: 'What is time complexity of binary search? Explain why.',
            reference_answer: 'The time complexity of binary search is O(log n). This is because binary search divides the search space in half during each iteration. If the size of the array is n, after 1 step it is n/2, after 2 steps n/4, and after k steps n/2^k. Solving for n/2^k = 1 gives k = log2(n).',
            max_marks: 10,
            student_answer: 'Binary search complexity is O(n) because it searches the array. You have to look at elements one by one if they are sorted.',
            similarity_score: 0.35,
            marks_obtained: 2.0
          },
          {
            id: 'd6',
            question: 'Define Object-Oriented Programming (OOP) and its four core principles.',
            reference_answer: 'OOP is a programming paradigm based on the concept of "objects" containing data and code. The four core principles are: Encapsulation (hiding internal state), Abstraction (hiding implementation details), Inheritance (reusing code from parent classes), and Polymorphism (allowing one interface to represent multiple forms).',
            max_marks: 10,
            student_answer: 'OOP is Object Oriented Programming. It uses classes. The pillars are Encapsulation (hiding variables), Inheritance (extending classes), and Polymorphism. Abstraction is also one.',
            similarity_score: 0.76,
            marks_obtained: 8.0
          }
        ]
      },
      {
        id: 'eval-3',
        student_name: 'Marcus Vance',
        paper_id: 'paper-1',
        exam_name: 'Mid-Term Exam 2024',
        subject: 'Computer Science',
        total_marks: 0.0,
        max_marks: 30,
        created_at: new Date(Date.now() - 1 * 24 * 3600000).toISOString(),
        status: 'Processing',
        details: []
      },
      {
        id: 'eval-4',
        student_name: 'Sarah Jenkins',
        paper_id: 'paper-1',
        exam_name: 'Mid-Term Exam 2024',
        subject: 'Computer Science',
        total_marks: 0.0,
        max_marks: 30,
        created_at: new Date(Date.now() - 1 * 24 * 3600000).toISOString(),
        status: 'Pending',
        details: []
      },
      {
        id: 'eval-5',
        student_name: 'Timmy O\'Connor',
        paper_id: 'paper-1',
        exam_name: 'Mid-Term Exam 2024',
        subject: 'Computer Science',
        total_marks: 0.0,
        max_marks: 30,
        created_at: new Date(Date.now() - 1 * 24 * 3600000).toISOString(),
        status: 'Failed',
        details: []
      }
    ]

    // 3. Initial Activities
    this.activities = [
      { id: 'act-1', title: 'Teacher uploaded Mid-Term Exam 2024 CS paper', time: '5 days ago', type: 'upload' },
      { id: 'act-2', title: 'AI started evaluation batch for Mid-Term CS (5 students)', time: '3 days ago', type: 'eval_start' },
      { id: 'act-3', title: 'Evaluation completed for Alexander Wright (25.5 / 30)', time: '3 days ago', type: 'eval_end' },
      { id: 'act-4', title: 'Teacher revised marks for Elena Rostova (CS Q2 updated)', time: '2 days ago', type: 'grades' },
      { id: 'act-5', title: 'AI assessment report generated and exported as PDF', time: '1 day ago', type: 'report' }
    ]

    // 4. Initial Teachers
    this.teachers = [
      { teacher_id: 't-1', name: 'Dr. Clara Oswald', email: 'clara@university.edu', subject: 'Computer Science', employee_id: 'EMP001' },
      { teacher_id: 't-2', name: 'Professor John Smith', email: 'john@university.edu', subject: 'Artificial Intelligence', employee_id: 'EMP002' }
    ]

    // 5. Initial Subjects
    this.subjects = [
      { id: 's-1', name: 'Computer Science', code: 'CSE-101' },
      { id: 's-2', name: 'Artificial Intelligence', code: 'CSE-302' },
      { id: 's-3', name: 'Physics', code: 'PHY-201' }
    ]

    this.saveToStorage()
  }

  // --- API Mimics ---
  getDashboardStats() {
    const totalPapers = this.papers.length
    const completedEvals = this.evaluations.filter(e => e.status === 'Completed')
    const totalEvaluated = completedEvals.length
    
    let sumMarks = 0
    let totalMaxMarks = 0
    completedEvals.forEach(e => {
      sumMarks += e.total_marks
      totalMaxMarks += e.max_marks
    })
    
    const avgMarks = totalEvaluated > 0 ? parseFloat((sumMarks / totalEvaluated).toFixed(1)) : 0
    const accuracy = 94.6 // Demo grade correctness similarity ratio
    const pendingReviews = this.evaluations.filter(e => e.status === 'Pending' || e.status === 'Processing').length

    return {
      total_question_papers: totalPapers,
      total_evaluated_sheets: totalEvaluated,
      average_marks: avgMarks,
      accuracy: accuracy,
      pending_reviews: pendingReviews,
      total_submissions: this.evaluations.length
    }
  }

  getPapers() {
    return this.papers.map(p => ({
      id: p.id,
      subject: p.subject,
      exam_name: p.exam_name,
      created_at: p.created_at,
      total_marks: p.total_marks
    }))
  }

  getPaper(id: string) {
    const paper = this.papers.find(p => p.id === id)
    if (!paper) throw new Error('Paper not found')
    return paper
  }

  createPaper(subject: string, exam_name: string, file: File | null) {
    const newPaper: MockQuestionPaper = {
      id: `paper-${Date.now()}`,
      subject,
      exam_name,
      created_at: new Date().toISOString(),
      total_marks: 30,
      questions: [
        {
          id: `q-${Date.now()}-1`,
          text: `Explain the foundational concept of ${subject} as requested in ${exam_name}.`,
          marks: 10,
          ref_answer: `AI generated sample reference answer for ${subject} exam. This represents the full marks grading criteria.`
        },
        {
          id: `q-${Date.now()}-2`,
          text: `Detail the key methodologies or structures used in ${subject}.`,
          marks: 10,
          ref_answer: `AI generated sample reference answer for Q2 regarding ${exam_name}: detailed analytical stages.`
        },
        {
          id: `q-${Date.now()}-3`,
          text: `Summarize the future trends and limitations of ${subject}.`,
          marks: 10,
          ref_answer: `AI generated reference solution: outlining modern applications, efficiency constraints, and edge cases.`
        }
      ]
    }
    this.papers.unshift(newPaper)
    
    // Add activity
    this.activities.unshift({
      id: `act-${Date.now()}`,
      title: `Teacher uploaded ${exam_name} (${subject}) question paper`,
      time: 'Just now',
      type: 'upload'
    })

    this.saveToStorage()
    return newPaper
  }

  deletePaper(id: string) {
    this.papers = this.papers.filter(p => p.id !== id)
    this.evaluations = this.evaluations.filter(e => e.paper_id !== id)
    this.saveToStorage()
  }

  getEvaluationReports(paperId: string) {
    return this.evaluations
      .filter(e => e.paper_id === paperId)
      .map(e => ({
        id: e.id,
        student_name: e.student_name,
        total_marks: e.total_marks,
        created_at: e.created_at,
        status: e.status
      }))
  }

  getEvaluationDetail(evalId: string) {
    const ev = this.evaluations.find(e => e.id === evalId)
    if (!ev) throw new Error('Evaluation not found')
    
    // If it doesn't have details, populate them (e.g. for pending/newly processed ones)
    if ((!ev.details || ev.details.length === 0) && ev.status === 'Completed') {
      const paper = this.papers.find(p => p.id === ev.paper_id)
      if (paper) {
        ev.details = paper.questions.map((q, idx) => ({
          id: `d-${ev.id}-${idx}`,
          question: q.text,
          reference_answer: q.ref_answer,
          max_marks: q.marks,
          student_answer: `Sample student answer for ${q.text.slice(0, 40)}... This represents a typical solution.`,
          similarity_score: 0.7 + Math.random() * 0.25,
          marks_obtained: Math.round(q.marks * (0.6 + Math.random() * 0.4) * 2) / 2
        }))
        ev.total_marks = ev.details.reduce((acc, curr) => acc + curr.marks_obtained, 0)
        this.saveToStorage()
      }
    }
    
    return {
      student_name: ev.student_name,
      exam_name: ev.exam_name,
      total_marks: ev.total_marks,
      status: ev.status,
      details: ev.details || []
    }
  }

  updateEvaluationMarks(evalId: string, marks: Record<string, number>) {
    const ev = this.evaluations.find(e => e.id === evalId)
    if (!ev) throw new Error('Evaluation not found')

    if (ev.details) {
      ev.details = ev.details.map(d => {
        if (d.id && marks[d.id] !== undefined) {
          d.marks_obtained = marks[d.id]
        }
        return d
      })
      ev.total_marks = ev.details.reduce((acc, curr) => acc + curr.marks_obtained, 0)
      ev.status = 'Completed'
    }

    // Add activity
    this.activities.unshift({
      id: `act-${Date.now()}`,
      title: `Teacher revised marks for ${ev.student_name} (${ev.exam_name})`,
      time: 'Just now',
      type: 'grades'
    })

    this.saveToStorage()
    return ev
  }

  uploadAnswerSheets(paperId: string, files: File[]) {
    const paper = this.getPaper(paperId)
    const newEvals: MockEvaluationResult[] = files.map((file, index) => {
      const student_name = file.name
        .replace(/\.[^/.]+$/, "") // remove extension
        .split('_')
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ')
      
      const evalId = `eval-${Date.now()}-${index}`

      // Create details
      const details: MockEvaluationDetail[] = paper.questions.map((q, qIdx) => {
        const score = 0.5 + Math.random() * 0.45
        return {
          id: `det-${evalId}-${qIdx}`,
          question: q.text,
          reference_answer: q.ref_answer,
          max_marks: q.marks,
          student_answer: `Sample student answer extracted from file. Address the theoretical and applied constraints.`,
          similarity_score: score,
          marks_obtained: Math.round(q.marks * score * 2) / 2
        }
      })

      const total = details.reduce((acc, curr) => acc + curr.marks_obtained, 0)

      return {
        id: evalId,
        student_name,
        paper_id: paperId,
        exam_name: paper.exam_name,
        subject: paper.subject,
        total_marks: total,
        max_marks: paper.total_marks,
        created_at: new Date().toISOString(),
        status: 'Completed',
        details
      }
    })

    this.evaluations = [...newEvals, ...this.evaluations]

    this.activities.unshift({
      id: `act-${Date.now()}`,
      title: `AI completed evaluation of ${files.length} answer sheets for ${paper.exam_name}`,
      time: 'Just now',
      type: 'eval_end'
    })

    this.saveToStorage()
    return newEvals
  }

  triggerAIEvaluation(paperId: string) {
    const pendings = this.evaluations.filter(e => e.paper_id === paperId && e.status !== 'Completed')
    if (pendings.length === 0) return 0
    
    pendings.forEach(e => {
      e.status = 'Completed'
    })
    
    this.saveToStorage()
    return pendings.length
  }

  createTeacher(name: string, email: string, subject: string, employee_id: string) {
    const newTeacher = {
      teacher_id: `t-${Date.now()}`,
      name,
      email,
      subject,
      employee_id
    }
    this.teachers.push(newTeacher)
    this.saveToStorage()
    return newTeacher
  }

  createSubject(name: string, code: string | null, description?: string) {
    const newSubject = {
      id: `s-${Date.now()}`,
      name,
      code,
      description
    }
    this.subjects.push(newSubject)
    this.saveToStorage()
    return newSubject
  }

  getAdminReports() {
    const totalAnswerSheets = this.evaluations.length
    const evaluated = this.evaluations.filter(e => e.status === 'Completed').length
    const pending = this.evaluations.filter(e => e.status === 'Pending' || e.status === 'Processing').length
    const totalTeachers = this.teachers.length
    
    const completedEvals = this.evaluations.filter(e => e.status === 'Completed')
    const sumMarks = completedEvals.reduce((acc, c) => acc + c.total_marks, 0)
    const avgMarks = completedEvals.length > 0 ? parseFloat((sumMarks / completedEvals.length).toFixed(1)) : 0.0
    
    return {
      total_answer_sheets: totalAnswerSheets,
      evaluated: evaluated,
      pending: pending,
      average_marks: avgMarks,
      total_teachers: totalTeachers,
      average_ai_accuracy: 0.946
    }
  }
}

export const mockDb = new MockDatabase()




