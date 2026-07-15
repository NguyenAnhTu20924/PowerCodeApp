import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react'
import './App.css'
import {
  Crf11_textbooksService,
  Crf11_useraccountsService,
} from './generated'
import type {
  Crf11_textbooks,
  Crf11_textbooksBase,
  Crf11_textbookscrf11_category,
} from './generated/models/Crf11_textbooksModel'
import type {
  Crf11_useraccounts,
  Crf11_useraccountsBase,
} from './generated/models/Crf11_useraccountsModel'

type Textbook = Partial<Crf11_textbooks> & { crf11_textbookid: string }
type LibraryUser = Partial<Crf11_useraccounts> & { crf11_useraccountid: string }
type CategoryCode = Crf11_textbookscrf11_category
type ViewName = 'catalog' | 'circulation' | 'members' | 'insights'
type StockFilter = 'all' | 'available' | 'low' | 'out'
type RoleFilter = 'all' | 'admins' | 'readers'
type LoanType = 'borrow' | 'return'
type SyncMode = 'loading' | 'connected' | 'demo'

type BookForm = {
  title: string
  author: string
  isbn: string
  publisher: string
  publicationYear: string
  category: CategoryCode
  shelfLocation: string
  totalQuantity: string
  remainingQuantity: string
  description: string
}

type UserForm = {
  fullName: string
  username: string
  email: string
  phone: string
  className: string
  role: '0' | '1'
  status: '0' | '1'
}

type LoanForm = {
  type: LoanType
  userId: string
  bookId: string
  dueDate: string
}

type LoanRecord = {
  id: string
  type: LoanType
  bookId: string
  bookTitle: string
  userId: string
  userName: string
  createdAt: string
  dueDate: string
  quantityAfter: number
}

const CURRENT_YEAR = new Date().getFullYear()
const DEFAULT_CATEGORY: CategoryCode = 5

const CATEGORY_LABELS: Record<CategoryCode, string> = {
  0: 'Sách giáo khoa',
  1: 'Kỹ năng sống',
  2: 'Văn học',
  3: 'Văn học Việt Nam',
  4: 'Khoa học xã hội',
  5: 'Công nghệ thông tin',
  6: 'Lịch sử',
}

const CATEGORY_TONES: Record<CategoryCode, string> = {
  0: 'tone-gold',
  1: 'tone-mint',
  2: 'tone-rose',
  3: 'tone-coral',
  4: 'tone-sky',
  5: 'tone-ink',
  6: 'tone-olive',
}

const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS).map(([value, label]) => ({
  label,
  value: Number(value) as CategoryCode,
}))

const NAV_ITEMS: Array<{ id: ViewName; label: string; marker: string }> = [
  { id: 'catalog', label: 'Kho sách', marker: '01' },
  { id: 'circulation', label: 'Mượn trả', marker: '02' },
  { id: 'members', label: 'Độc giả', marker: '03' },
  { id: 'insights', label: 'Báo cáo', marker: '04' },
]

const emptyBookForm: BookForm = {
  title: '',
  author: '',
  isbn: '',
  publisher: '',
  publicationYear: String(CURRENT_YEAR),
  category: DEFAULT_CATEGORY,
  shelfLocation: '',
  totalQuantity: '1',
  remainingQuantity: '1',
  description: '',
}

const emptyUserForm: UserForm = {
  fullName: '',
  username: '',
  email: '',
  phone: '',
  className: '',
  role: '1',
  status: '0',
}

const SAMPLE_TEXTBOOKS: Textbook[] = [
  {
    crf11_textbookid: 'sample-book-1',
    crf11_title: 'Lập trình TypeScript hiện đại',
    crf11_author: 'Nguyễn Minh Khang',
    crf11_isbn: '978-604-0-11234-1',
    crf11_publisher: 'HUST Press',
    crf11_publicationyear: 2025,
    crf11_category: 5,
    crf11_totalquantity: 18,
    crf11_remainingquantity: 12,
    crf11_shelflocation: 'A1-03',
    crf11_description: 'Từ nền tảng TypeScript đến kiến trúc frontend cho ứng dụng dữ liệu.',
    statecode: 0,
    statuscode: 1,
  },
  {
    crf11_textbookid: 'sample-book-2',
    crf11_title: 'Cơ sở dữ liệu cho hệ thống thông tin',
    crf11_author: 'Trần Thu Hà',
    crf11_isbn: '978-604-0-11888-8',
    crf11_publisher: 'NXB Khoa học',
    crf11_publicationyear: 2024,
    crf11_category: 5,
    crf11_totalquantity: 14,
    crf11_remainingquantity: 3,
    crf11_shelflocation: 'B2-11',
    crf11_description: 'Thiết kế dữ liệu, chuẩn hóa, truy vấn và vận hành hệ quản trị quan hệ.',
    statecode: 0,
    statuscode: 1,
  },
  {
    crf11_textbookid: 'sample-book-3',
    crf11_title: 'Dế Mèn phiêu lưu ký',
    crf11_author: 'Tô Hoài',
    crf11_isbn: '978-604-2-00945-8',
    crf11_publisher: 'NXB Kim Đồng',
    crf11_publicationyear: 2023,
    crf11_category: 3,
    crf11_totalquantity: 10,
    crf11_remainingquantity: 0,
    crf11_shelflocation: 'C4-02',
    crf11_description: 'Tác phẩm văn học Việt Nam kinh điển dành cho nhiều thế hệ độc giả.',
    statecode: 0,
    statuscode: 1,
  },
  {
    crf11_textbookid: 'sample-book-4',
    crf11_title: 'Tư duy phản biện trong học tập',
    crf11_author: 'Lê Hoàng Anh',
    crf11_isbn: '978-604-0-10902-0',
    crf11_publisher: 'NXB Giáo dục',
    crf11_publicationyear: 2022,
    crf11_category: 1,
    crf11_totalquantity: 22,
    crf11_remainingquantity: 17,
    crf11_shelflocation: 'D1-08',
    crf11_description: 'Các kỹ thuật đọc, ghi chú, đặt câu hỏi và giải quyết vấn đề.',
    statecode: 0,
    statuscode: 1,
  },
  {
    crf11_textbookid: 'sample-book-5',
    crf11_title: 'Lịch sử Việt Nam cận đại',
    crf11_author: 'Phạm Quang Huy',
    crf11_isbn: '978-604-0-12045-2',
    crf11_publisher: 'NXB Đại học Quốc gia',
    crf11_publicationyear: 2021,
    crf11_category: 6,
    crf11_totalquantity: 12,
    crf11_remainingquantity: 5,
    crf11_shelflocation: 'E3-15',
    crf11_description: 'Dòng sự kiện, bối cảnh xã hội và các chuyển biến quan trọng.',
    statecode: 0,
    statuscode: 1,
  },
  {
    crf11_textbookid: 'sample-book-6',
    crf11_title: 'Xã hội học nhập môn',
    crf11_author: 'Mai Phương Linh',
    crf11_isbn: '978-604-0-10110-9',
    crf11_publisher: 'Tri Thức',
    crf11_publicationyear: 2020,
    crf11_category: 4,
    crf11_totalquantity: 9,
    crf11_remainingquantity: 7,
    crf11_shelflocation: 'F2-06',
    crf11_description: 'Khái niệm nền tảng, phương pháp nghiên cứu và các chủ đề xã hội đương đại.',
    statecode: 0,
    statuscode: 1,
  },
]

const SAMPLE_USERS: LibraryUser[] = [
  {
    crf11_useraccountid: 'sample-user-1',
    crf11_fullname: 'Nguyễn An Bình',
    crf11_username: 'anbinh',
    crf11_emailaddress: 'anbinh@hust.edu.vn',
    crf11_phonenumber: '0901 234 567',
    crf11_class: 'IT1-02',
    crf11_role: 1,
    crf11_status: 0,
    crf11_joindate: '2026-02-10',
    statecode: 0,
    statuscode: 1,
  },
  {
    crf11_useraccountid: 'sample-user-2',
    crf11_fullname: 'Trần Khánh Linh',
    crf11_username: 'khanhlinh',
    crf11_emailaddress: 'khanhlinh@hust.edu.vn',
    crf11_phonenumber: '0912 888 456',
    crf11_class: 'DS-04',
    crf11_role: 1,
    crf11_status: 0,
    crf11_joindate: '2026-03-05',
    statecode: 0,
    statuscode: 1,
  },
  {
    crf11_useraccountid: 'sample-user-3',
    crf11_fullname: 'Lê Quang Minh',
    crf11_username: 'lqminh',
    crf11_emailaddress: 'minh.library@hust.edu.vn',
    crf11_phonenumber: '0988 312 000',
    crf11_class: 'Library',
    crf11_role: 0,
    crf11_status: 0,
    crf11_joindate: '2026-01-18',
    statecode: 0,
    statuscode: 1,
  },
  {
    crf11_useraccountid: 'sample-user-4',
    crf11_fullname: 'Phạm Thu Trang',
    crf11_username: 'thutrang',
    crf11_emailaddress: 'trang.pt@hust.edu.vn',
    crf11_phonenumber: '0977 444 118',
    crf11_class: 'SE-01',
    crf11_role: 1,
    crf11_status: 1,
    crf11_joindate: '2025-11-25',
    statecode: 0,
    statuscode: 2,
  },
]

const nextDueDate = () => {
  const date = new Date()
  date.setDate(date.getDate() + 14)
  return date.toISOString().slice(0, 10)
}

const makeId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`

const getErrorMessage = (error: unknown) => {
  if (error instanceof Error) {
    return error.message
  }

  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message?: unknown }).message)
  }

  return 'Không rõ lỗi'
}

const formatDate = (value?: string) => {
  if (!value) {
    return 'Chưa có'
  }

  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value))
}

const getNumber = (value: number | undefined, fallback = 0) =>
  Number.isFinite(value) ? Number(value) : fallback

const normalize = (value?: string | number) =>
  String(value ?? '').toLocaleLowerCase('vi-VN')

const getCategoryLabel = (book: Textbook) => {
  if (book.crf11_category === undefined) {
    return 'Chưa phân loại'
  }

  return CATEGORY_LABELS[book.crf11_category] ?? book.crf11_categoryname ?? 'Chưa phân loại'
}

const getBookTone = (book: Textbook) =>
  book.crf11_category === undefined ? 'tone-neutral' : CATEGORY_TONES[book.crf11_category]

const getBookInitials = (title?: string) => {
  const words = (title || 'E Library').trim().split(/\s+/).slice(0, 2)
  return words.map((word) => word.charAt(0).toLocaleUpperCase('vi-VN')).join('')
}

const getStockInfo = (book: Textbook) => {
  const total = Math.max(0, getNumber(book.crf11_totalquantity))
  const remaining = Math.max(0, getNumber(book.crf11_remainingquantity))
  const ratio = total > 0 ? Math.min(100, Math.round((remaining / total) * 100)) : 0

  if (remaining === 0) {
    return { label: 'Hết sách', className: 'danger', ratio, total, remaining }
  }

  if (remaining <= 3 || ratio <= 25) {
    return { label: 'Sắp hết', className: 'warning', ratio, total, remaining }
  }

  return { label: 'Sẵn sàng', className: 'good', ratio, total, remaining }
}

const createBookFormFromRecord = (book?: Textbook): BookForm => ({
  title: book?.crf11_title ?? '',
  author: book?.crf11_author ?? '',
  isbn: book?.crf11_isbn ?? '',
  publisher: book?.crf11_publisher ?? '',
  publicationYear: String(book?.crf11_publicationyear ?? CURRENT_YEAR),
  category: book?.crf11_category ?? DEFAULT_CATEGORY,
  shelfLocation: book?.crf11_shelflocation ?? '',
  totalQuantity: String(book?.crf11_totalquantity ?? 1),
  remainingQuantity: String(book?.crf11_remainingquantity ?? book?.crf11_totalquantity ?? 1),
  description: book?.crf11_description ?? '',
})

const parseBookForm = (form: BookForm): Partial<Omit<Crf11_textbooksBase, 'crf11_textbookid'>> => {
  const totalQuantity = Math.max(0, Number.parseInt(form.totalQuantity, 10) || 0)
  const remainingQuantity = Math.min(
    totalQuantity,
    Math.max(0, Number.parseInt(form.remainingQuantity, 10) || 0),
  )
  const publicationYear = Math.min(
    CURRENT_YEAR + 1,
    Math.max(1900, Number.parseInt(form.publicationYear, 10) || CURRENT_YEAR),
  )

  return {
    crf11_title: form.title.trim(),
    crf11_author: form.author.trim(),
    crf11_isbn: form.isbn.trim(),
    crf11_publisher: form.publisher.trim(),
    crf11_publicationyear: publicationYear,
    crf11_category: form.category,
    crf11_shelflocation: form.shelfLocation.trim(),
    crf11_totalquantity: totalQuantity,
    crf11_remainingquantity: remainingQuantity,
    crf11_description: form.description.trim(),
    statecode: 0,
    statuscode: 1,
  }
}

const toTextbookCreatePayload = (
  record: Partial<Omit<Crf11_textbooksBase, 'crf11_textbookid'>>,
) => record as Omit<Crf11_textbooksBase, 'crf11_textbookid'>

const parseUserForm = (form: UserForm): Partial<Omit<Crf11_useraccountsBase, 'crf11_useraccountid'>> => ({
  crf11_fullname: form.fullName.trim(),
  crf11_username: form.username.trim(),
  crf11_emailaddress: form.email.trim(),
  crf11_phonenumber: form.phone.trim(),
  crf11_class: form.className.trim(),
  crf11_role: Number(form.role) as 0 | 1,
  crf11_status: Number(form.status) as 0 | 1,
  crf11_joindate: new Date().toISOString(),
  statecode: 0,
  statuscode: Number(form.status) === 0 ? 1 : 2,
})

const toUserCreatePayload = (
  record: Partial<Omit<Crf11_useraccountsBase, 'crf11_useraccountid'>>,
) => record as Omit<Crf11_useraccountsBase, 'crf11_useraccountid'>

function App() {
  const [activeView, setActiveView] = useState<ViewName>('catalog')
  const [syncMode, setSyncMode] = useState<SyncMode>('loading')
  const [isLoading, setIsLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [textbooks, setTextbooks] = useState<Textbook[]>([])
  const [users, setUsers] = useState<LibraryUser[]>([])
  const [loanRecords, setLoanRecords] = useState<LoanRecord[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<'all' | string>('all')
  const [stockFilter, setStockFilter] = useState<StockFilter>('all')
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all')
  const [selectedBookId, setSelectedBookId] = useState<string>('')
  const [editingBookId, setEditingBookId] = useState<string | null>(null)
  const [bookForm, setBookForm] = useState<BookForm>(emptyBookForm)
  const [userForm, setUserForm] = useState<UserForm>(emptyUserForm)
  const [loanForm, setLoanForm] = useState<LoanForm>({
    type: 'borrow',
    userId: '',
    bookId: '',
    dueDate: nextDueDate(),
  })
  const [isSavingBook, setIsSavingBook] = useState(false)
  const [isSavingUser, setIsSavingUser] = useState(false)
  const [isLoanBusy, setIsLoanBusy] = useState(false)

  const loadLibraryData = useCallback(async () => {
    setIsLoading(true)
    setSyncMode('loading')

    try {
      const [booksResult, usersResult] = await Promise.all([
        Crf11_textbooksService.getAll({
          maxPageSize: 200,
          orderBy: ['crf11_title asc'],
          select: [
            'crf11_textbookid',
            'crf11_title',
            'crf11_author',
            'crf11_category',
            'crf11_description',
            'crf11_isbn',
            'crf11_publicationyear',
            'crf11_publisher',
            'crf11_remainingquantity',
            'crf11_shelflocation',
            'crf11_totalquantity',
            'statecode',
            'statuscode',
          ],
        }),
        Crf11_useraccountsService.getAll({
          maxPageSize: 200,
          orderBy: ['crf11_fullname asc'],
          select: [
            'crf11_useraccountid',
            'crf11_fullname',
            'crf11_username',
            'crf11_emailaddress',
            'crf11_phonenumber',
            'crf11_class',
            'crf11_role',
            'crf11_status',
            'crf11_joindate',
            'statecode',
            'statuscode',
          ],
        }),
      ])

      if (!booksResult.success || !usersResult.success) {
        const message = getErrorMessage(booksResult.error ?? usersResult.error)
        throw new Error(message)
      }

      setTextbooks(booksResult.data)
      setUsers(usersResult.data)
      setSyncMode('connected')
      setToast('Đã tải dữ liệu thư viện từ Dataverse.')
    } catch (error) {
      setTextbooks(SAMPLE_TEXTBOOKS)
      setUsers(SAMPLE_USERS)
      setSyncMode('demo')
      setToast(`Đang chạy dữ liệu mẫu cục bộ. ${getErrorMessage(error)}`)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadLibraryData()
    }, 0)

    return () => window.clearTimeout(timer)
  }, [loadLibraryData])

  useEffect(() => {
    if (!toast) {
      return undefined
    }

    const timer = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const stats = useMemo(() => {
    const totalCopies = textbooks.reduce(
      (sum, book) => sum + Math.max(0, getNumber(book.crf11_totalquantity)),
      0,
    )
    const availableCopies = textbooks.reduce(
      (sum, book) => sum + Math.max(0, getNumber(book.crf11_remainingquantity)),
      0,
    )
    const borrowedCopies = Math.max(0, totalCopies - availableCopies)
    const lowStockTitles = textbooks.filter((book) => getStockInfo(book).className === 'warning').length
    const outOfStockTitles = textbooks.filter((book) => getStockInfo(book).className === 'danger').length
    const activeUsers = users.filter((user) => user.crf11_status !== 1).length

    return {
      totalTitles: textbooks.length,
      totalCopies,
      availableCopies,
      borrowedCopies,
      lowStockTitles,
      outOfStockTitles,
      activeUsers,
      availabilityRate: totalCopies > 0 ? Math.round((availableCopies / totalCopies) * 100) : 0,
    }
  }, [textbooks, users])

  const filteredBooks = useMemo(() => {
    return textbooks.filter((book) => {
      const stock = getStockInfo(book)
      const categoryMatches =
        categoryFilter === 'all' || String(book.crf11_category) === categoryFilter
      const statusMatches =
        stockFilter === 'all' ||
        (stockFilter === 'available' && stock.remaining > 0) ||
        (stockFilter === 'low' && stock.className === 'warning') ||
        (stockFilter === 'out' && stock.className === 'danger')
      const searchable = [
        book.crf11_title,
        book.crf11_author,
        book.crf11_isbn,
        book.crf11_publisher,
        book.crf11_shelflocation,
        getCategoryLabel(book),
      ]
        .map(normalize)
        .join(' ')

      return categoryMatches && statusMatches && searchable.includes(normalize(searchTerm))
    })
  }, [categoryFilter, searchTerm, stockFilter, textbooks])

  const effectiveSelectedBookId =
    selectedBookId && textbooks.some((book) => book.crf11_textbookid === selectedBookId)
      ? selectedBookId
      : textbooks[0]?.crf11_textbookid ?? ''

  const selectedBook = useMemo(
    () => textbooks.find((book) => book.crf11_textbookid === effectiveSelectedBookId),
    [effectiveSelectedBookId, textbooks],
  )

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const roleMatches =
        roleFilter === 'all' ||
        (roleFilter === 'admins' && user.crf11_role === 0) ||
        (roleFilter === 'readers' && user.crf11_role !== 0)
      const searchable = [
        user.crf11_fullname,
        user.crf11_username,
        user.crf11_emailaddress,
        user.crf11_class,
        user.crf11_phonenumber,
      ]
        .map(normalize)
        .join(' ')

      return roleMatches && searchable.includes(normalize(searchTerm))
    })
  }, [roleFilter, searchTerm, users])

  const effectiveLoanBookId =
    loanForm.bookId && textbooks.some((book) => book.crf11_textbookid === loanForm.bookId)
      ? loanForm.bookId
      : textbooks[0]?.crf11_textbookid ?? ''
  const effectiveLoanUserId =
    loanForm.userId && users.some((user) => user.crf11_useraccountid === loanForm.userId)
      ? loanForm.userId
      : users[0]?.crf11_useraccountid ?? ''

  const selectedLoanBook = useMemo(
    () => textbooks.find((book) => book.crf11_textbookid === effectiveLoanBookId),
    [effectiveLoanBookId, textbooks],
  )

  const selectedLoanUser = useMemo(
    () => users.find((user) => user.crf11_useraccountid === effectiveLoanUserId),
    [effectiveLoanUserId, users],
  )

  const categoryBreakdown = useMemo(() => {
    return CATEGORY_OPTIONS.map((category) => {
      const categoryBooks = textbooks.filter((book) => book.crf11_category === category.value)
      const copies = categoryBooks.reduce(
        (sum, book) => sum + Math.max(0, getNumber(book.crf11_totalquantity)),
        0,
      )

      return {
        ...category,
        titles: categoryBooks.length,
        copies,
        ratio: textbooks.length > 0 ? Math.round((categoryBooks.length / textbooks.length) * 100) : 0,
      }
    }).filter((item) => item.titles > 0)
  }, [textbooks])

  const lowStockBooks = useMemo(
    () => textbooks.filter((book) => getStockInfo(book).className !== 'good'),
    [textbooks],
  )

  const syncLabel =
    syncMode === 'connected'
      ? 'Dataverse đã kết nối'
      : syncMode === 'loading'
        ? 'Đang tải dữ liệu'
        : 'Demo cục bộ'

  const handleBookSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const record = parseBookForm(bookForm)

    if (!record.crf11_title) {
      setToast('Vui lòng nhập tên sách.')
      return
    }

    setIsSavingBook(true)

    try {
      if (editingBookId) {
        setTextbooks((currentBooks) =>
          currentBooks.map((book) =>
            book.crf11_textbookid === editingBookId ? { ...book, ...record } : book,
          ),
        )

        if (syncMode === 'connected') {
          const result = await Crf11_textbooksService.update(editingBookId, record)
          if (!result.success) {
            throw new Error(getErrorMessage(result.error))
          }
        }

        setToast('Đã cập nhật thông tin sách.')
      } else {
        const optimisticBook: Textbook = {
          ...record,
          crf11_textbookid: makeId('book'),
        }

        setTextbooks((currentBooks) => [optimisticBook, ...currentBooks])
        setSelectedBookId(optimisticBook.crf11_textbookid)

        if (syncMode === 'connected') {
          const result = await Crf11_textbooksService.create(toTextbookCreatePayload(record))
          if (!result.success) {
            throw new Error(getErrorMessage(result.error))
          }

          if (result.data?.crf11_textbookid) {
            setTextbooks((currentBooks) =>
              currentBooks.map((book) =>
                book.crf11_textbookid === optimisticBook.crf11_textbookid ? result.data : book,
              ),
            )
            setSelectedBookId(result.data.crf11_textbookid)
          }
        }

        setToast('Đã thêm sách vào kho.')
      }

      setEditingBookId(null)
      setBookForm(emptyBookForm)
    } catch (error) {
      setToast(`Dữ liệu đã cập nhật cục bộ, nhưng chưa đồng bộ được. ${getErrorMessage(error)}`)
      setSyncMode('demo')
    } finally {
      setIsSavingBook(false)
    }
  }

  const handleEditBook = (book: Textbook) => {
    setEditingBookId(book.crf11_textbookid)
    setBookForm(createBookFormFromRecord(book))
    setSelectedBookId(book.crf11_textbookid)
    setActiveView('catalog')
  }

  const handleDeleteBook = async (book: Textbook) => {
    const title = book.crf11_title ?? 'sách này'
    const confirmed = window.confirm(`Xóa "${title}" khỏi kho sách?`)

    if (!confirmed) {
      return
    }

    setTextbooks((currentBooks) =>
      currentBooks.filter((item) => item.crf11_textbookid !== book.crf11_textbookid),
    )

    if (syncMode === 'connected') {
      try {
        await Crf11_textbooksService.delete(book.crf11_textbookid)
      } catch (error) {
        setToast(`Đã xóa cục bộ, nhưng chưa đồng bộ được. ${getErrorMessage(error)}`)
        setSyncMode('demo')
        return
      }
    }

    setToast('Đã xóa sách khỏi danh mục.')
  }

  const handleUserSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const record = parseUserForm(userForm)

    if (!record.crf11_fullname || !record.crf11_username) {
      setToast('Vui lòng nhập họ tên và tên đăng nhập.')
      return
    }

    setIsSavingUser(true)

    try {
      const optimisticUser: LibraryUser = {
        ...record,
        crf11_useraccountid: makeId('user'),
      }

      setUsers((currentUsers) => [optimisticUser, ...currentUsers])

      if (syncMode === 'connected') {
        const result = await Crf11_useraccountsService.create(toUserCreatePayload(record))
        if (!result.success) {
          throw new Error(getErrorMessage(result.error))
        }

        if (result.data?.crf11_useraccountid) {
          setUsers((currentUsers) =>
            currentUsers.map((user) =>
              user.crf11_useraccountid === optimisticUser.crf11_useraccountid
                ? result.data
                : user,
            ),
          )
        }
      }

      setUserForm(emptyUserForm)
      setToast('Đã thêm độc giả mới.')
    } catch (error) {
      setToast(`Đã thêm cục bộ, nhưng chưa đồng bộ được. ${getErrorMessage(error)}`)
      setSyncMode('demo')
    } finally {
      setIsSavingUser(false)
    }
  }

  const handleToggleUserStatus = async (user: LibraryUser) => {
    const nextStatus = user.crf11_status === 1 ? 0 : 1
    const nextStatusCode = nextStatus === 0 ? 1 : 2

    setUsers((currentUsers) =>
      currentUsers.map((item) =>
        item.crf11_useraccountid === user.crf11_useraccountid
          ? { ...item, crf11_status: nextStatus, statuscode: nextStatusCode }
          : item,
      ),
    )

    if (syncMode === 'connected') {
      try {
        const result = await Crf11_useraccountsService.update(user.crf11_useraccountid, {
          crf11_status: nextStatus,
          statuscode: nextStatusCode,
        })

        if (!result.success) {
          throw new Error(getErrorMessage(result.error))
        }
      } catch (error) {
        setToast(`Trạng thái đã đổi cục bộ, nhưng chưa đồng bộ được. ${getErrorMessage(error)}`)
        setSyncMode('demo')
        return
      }
    }

    setToast(nextStatus === 0 ? 'Độc giả đã được kích hoạt.' : 'Độc giả đã tạm khóa.')
  }

  const persistBookQuantity = async (book: Textbook, nextQuantity: number) => {
    setTextbooks((currentBooks) =>
      currentBooks.map((item) =>
        item.crf11_textbookid === book.crf11_textbookid
          ? { ...item, crf11_remainingquantity: nextQuantity }
          : item,
      ),
    )

    if (syncMode !== 'connected') {
      return
    }

    const result = await Crf11_textbooksService.update(book.crf11_textbookid, {
      crf11_remainingquantity: nextQuantity,
    })

    if (!result.success) {
      throw new Error(getErrorMessage(result.error))
    }
  }

  const handleLoanSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!selectedLoanBook || !selectedLoanUser) {
      setToast('Vui lòng chọn sách và độc giả.')
      return
    }

    const stock = getStockInfo(selectedLoanBook)
    const total = Math.max(stock.total, stock.remaining)
    const nextQuantity = loanForm.type === 'borrow' ? stock.remaining - 1 : stock.remaining + 1

    if (loanForm.type === 'borrow' && stock.remaining <= 0) {
      setToast('Sách này đã hết, chưa thể cho mượn.')
      return
    }

    if (loanForm.type === 'return' && stock.remaining >= total) {
      setToast('Tồn kho đã đủ, không thể ghi nhận trả thêm.')
      return
    }

    setIsLoanBusy(true)

    try {
      await persistBookQuantity(selectedLoanBook, Math.max(0, Math.min(total, nextQuantity)))

      const record: LoanRecord = {
        id: makeId('loan'),
        type: loanForm.type,
        bookId: selectedLoanBook.crf11_textbookid,
        bookTitle: selectedLoanBook.crf11_title ?? 'Không tên',
        userId: selectedLoanUser.crf11_useraccountid,
        userName: selectedLoanUser.crf11_fullname ?? selectedLoanUser.crf11_username ?? 'Độc giả',
        createdAt: new Date().toISOString(),
        dueDate: loanForm.dueDate,
        quantityAfter: Math.max(0, Math.min(total, nextQuantity)),
      }

      setLoanRecords((currentRecords) => [record, ...currentRecords].slice(0, 12))
      setToast(loanForm.type === 'borrow' ? 'Đã ghi nhận mượn sách.' : 'Đã ghi nhận trả sách.')
    } catch (error) {
      setToast(`Giao dịch đã cập nhật cục bộ, nhưng chưa đồng bộ được. ${getErrorMessage(error)}`)
      setSyncMode('demo')
    } finally {
      setIsLoanBusy(false)
    }
  }

  const handleQuickBorrow = (book: Textbook) => {
    setLoanForm((currentForm) => ({
      ...currentForm,
      type: 'borrow',
      bookId: book.crf11_textbookid,
      dueDate: nextDueDate(),
    }))
    setActiveView('circulation')
  }

  const selectedBookStock = selectedBook ? getStockInfo(selectedBook) : null
  const loanBookStock = selectedLoanBook ? getStockInfo(selectedLoanBook) : null

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">EL</div>
          <div>
            <p>E-Library</p>
            <span>Power Apps Code App</span>
          </div>
        </div>

        <nav className="nav-list" aria-label="Điều hướng chính">
          {NAV_ITEMS.map((item) => (
            <button
              className={activeView === item.id ? 'nav-item active' : 'nav-item'}
              key={item.id}
              onClick={() => setActiveView(item.id)}
              type="button"
            >
              <span>{item.marker}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sync-panel">
          <div className={`sync-dot ${syncMode}`} />
          <div>
            <strong>{syncLabel}</strong>
            <span>{syncMode === 'demo' ? 'Thao tác vẫn chạy trên giao diện' : 'CRUD qua service generated'}</span>
          </div>
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">HUST Digital Library</p>
            <h1>Quản lý thư viện số</h1>
          </div>

          <div className="topbar-actions">
            <label className="search-field">
              <span>Tìm</span>
              <input
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Tên sách, tác giả, ISBN, độc giả..."
                type="search"
                value={searchTerm}
              />
            </label>
            <button
              className="icon-button"
              onClick={() => void loadLibraryData()}
              title="Tải lại dữ liệu"
              type="button"
            >
              ↻
            </button>
            <button className="primary-button" onClick={() => setActiveView('circulation')} type="button">
              <span>+</span>
              Mượn sách
            </button>
          </div>
        </header>

        {toast ? <div className="toast">{toast}</div> : null}

        <section className="stat-grid" aria-label="Tổng quan thư viện">
          <article className="stat-card">
            <span>Đầu sách</span>
            <strong>{stats.totalTitles}</strong>
            <small>{stats.totalCopies} bản trong kho</small>
          </article>
          <article className="stat-card accent">
            <span>Sẵn sàng</span>
            <strong>{stats.availableCopies}</strong>
            <small>{stats.availabilityRate}% khả dụng</small>
          </article>
          <article className="stat-card">
            <span>Đang mượn</span>
            <strong>{stats.borrowedCopies}</strong>
            <small>{loanRecords.length} giao dịch phiên này</small>
          </article>
          <article className="stat-card warn">
            <span>Cần xử lý</span>
            <strong>{stats.lowStockTitles + stats.outOfStockTitles}</strong>
            <small>{stats.activeUsers} độc giả hoạt động</small>
          </article>
        </section>

        {activeView === 'catalog' ? (
          <section className="catalog-view">
            <div className="panel catalog-panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">Catalog</p>
                  <h2>Kho sách</h2>
                </div>
                <div className="filter-row">
                  <select
                    aria-label="Lọc theo danh mục"
                    onChange={(event) => setCategoryFilter(event.target.value)}
                    value={categoryFilter}
                  >
                    <option value="all">Tất cả danh mục</option>
                    {CATEGORY_OPTIONS.map((category) => (
                      <option key={category.value} value={category.value}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Lọc theo tồn kho"
                    onChange={(event) => setStockFilter(event.target.value as StockFilter)}
                    value={stockFilter}
                  >
                    <option value="all">Mọi trạng thái</option>
                    <option value="available">Còn sách</option>
                    <option value="low">Sắp hết</option>
                    <option value="out">Hết sách</option>
                  </select>
                </div>
              </div>

              {isLoading ? <div className="empty-state">Đang tải kho sách...</div> : null}

              {!isLoading && filteredBooks.length === 0 ? (
                <div className="empty-state">Không tìm thấy sách phù hợp.</div>
              ) : null}

              <div className="book-grid">
                {filteredBooks.map((book) => {
                  const stock = getStockInfo(book)
                  const isSelected = book.crf11_textbookid === effectiveSelectedBookId

                  return (
                    <article
                      className={isSelected ? 'book-card selected' : 'book-card'}
                      key={book.crf11_textbookid}
                      onClick={() => setSelectedBookId(book.crf11_textbookid)}
                    >
                      <div className={`book-cover ${getBookTone(book)}`}>
                        <span>{getBookInitials(book.crf11_title)}</span>
                        <small>{book.crf11_publicationyear ?? CURRENT_YEAR}</small>
                      </div>
                      <div className="book-card-body">
                        <div className="book-title-row">
                          <h3>{book.crf11_title || 'Chưa đặt tên'}</h3>
                          <span className={`status-pill ${stock.className}`}>{stock.label}</span>
                        </div>
                        <p>{book.crf11_author || 'Chưa có tác giả'}</p>
                        <div className="book-tags">
                          <span>{getCategoryLabel(book)}</span>
                          <span>{book.crf11_shelflocation || 'Chưa xếp kệ'}</span>
                        </div>
                        <div className="stock-meter" aria-label={`Còn ${stock.remaining} trên ${stock.total}`}>
                          <span style={{ width: `${stock.ratio}%` }} />
                        </div>
                        <div className="card-actions">
                          <button
                            onClick={(event) => {
                              event.stopPropagation()
                              handleQuickBorrow(book)
                            }}
                            type="button"
                          >
                            Mượn
                          </button>
                          <button
                            onClick={(event) => {
                              event.stopPropagation()
                              handleEditBook(book)
                            }}
                            type="button"
                          >
                            Sửa
                          </button>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </div>

            <aside className="side-stack">
              <section className="panel detail-panel">
                {selectedBook && selectedBookStock ? (
                  <>
                    <div className="detail-top">
                      <div className={`book-cover large ${getBookTone(selectedBook)}`}>
                        <span>{getBookInitials(selectedBook.crf11_title)}</span>
                        <small>{selectedBook.crf11_publicationyear ?? CURRENT_YEAR}</small>
                      </div>
                      <div>
                        <p className="eyebrow">{getCategoryLabel(selectedBook)}</p>
                        <h2>{selectedBook.crf11_title}</h2>
                        <p>{selectedBook.crf11_author || 'Chưa có tác giả'}</p>
                      </div>
                    </div>

                    <p className="description">
                      {selectedBook.crf11_description || 'Chưa có mô tả cho đầu sách này.'}
                    </p>

                    <dl className="detail-list">
                      <div>
                        <dt>ISBN</dt>
                        <dd>{selectedBook.crf11_isbn || 'Chưa có'}</dd>
                      </div>
                      <div>
                        <dt>Nhà xuất bản</dt>
                        <dd>{selectedBook.crf11_publisher || 'Chưa có'}</dd>
                      </div>
                      <div>
                        <dt>Kệ</dt>
                        <dd>{selectedBook.crf11_shelflocation || 'Chưa xếp'}</dd>
                      </div>
                      <div>
                        <dt>Tồn kho</dt>
                        <dd>
                          {selectedBookStock.remaining}/{selectedBookStock.total}
                        </dd>
                      </div>
                    </dl>

                    <div className="detail-actions">
                      <button
                        className="primary-button"
                        onClick={() => handleQuickBorrow(selectedBook)}
                        type="button"
                      >
                        <span>+</span>
                        Mượn sách
                      </button>
                      <button onClick={() => handleEditBook(selectedBook)} type="button">
                        Sửa
                      </button>
                      <button className="danger-button" onClick={() => void handleDeleteBook(selectedBook)} type="button">
                        Xóa
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="empty-state">Chọn một đầu sách để xem chi tiết.</div>
                )}
              </section>

              <section className="panel form-panel">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">Quản trị</p>
                    <h2>{editingBookId ? 'Cập nhật sách' : 'Thêm sách'}</h2>
                  </div>
                  {editingBookId ? (
                    <button
                      className="icon-button"
                      onClick={() => {
                        setEditingBookId(null)
                        setBookForm(emptyBookForm)
                      }}
                      title="Hủy sửa"
                      type="button"
                    >
                      ×
                    </button>
                  ) : null}
                </div>

                <form className="form-grid" onSubmit={handleBookSubmit}>
                  <label className="wide">
                    <span>Tên sách</span>
                    <input
                      onChange={(event) => setBookForm({ ...bookForm, title: event.target.value })}
                      value={bookForm.title}
                    />
                  </label>
                  <label>
                    <span>Tác giả</span>
                    <input
                      onChange={(event) => setBookForm({ ...bookForm, author: event.target.value })}
                      value={bookForm.author}
                    />
                  </label>
                  <label>
                    <span>ISBN</span>
                    <input
                      onChange={(event) => setBookForm({ ...bookForm, isbn: event.target.value })}
                      value={bookForm.isbn}
                    />
                  </label>
                  <label>
                    <span>Danh mục</span>
                    <select
                      onChange={(event) =>
                        setBookForm({ ...bookForm, category: Number(event.target.value) as CategoryCode })
                      }
                      value={bookForm.category}
                    >
                      {CATEGORY_OPTIONS.map((category) => (
                        <option key={category.value} value={category.value}>
                          {category.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>Năm XB</span>
                    <input
                      min="1900"
                      onChange={(event) =>
                        setBookForm({ ...bookForm, publicationYear: event.target.value })
                      }
                      type="number"
                      value={bookForm.publicationYear}
                    />
                  </label>
                  <label>
                    <span>Tổng bản</span>
                    <input
                      min="0"
                      onChange={(event) =>
                        setBookForm({ ...bookForm, totalQuantity: event.target.value })
                      }
                      type="number"
                      value={bookForm.totalQuantity}
                    />
                  </label>
                  <label>
                    <span>Còn lại</span>
                    <input
                      min="0"
                      onChange={(event) =>
                        setBookForm({ ...bookForm, remainingQuantity: event.target.value })
                      }
                      type="number"
                      value={bookForm.remainingQuantity}
                    />
                  </label>
                  <label>
                    <span>Kệ</span>
                    <input
                      onChange={(event) =>
                        setBookForm({ ...bookForm, shelfLocation: event.target.value })
                      }
                      value={bookForm.shelfLocation}
                    />
                  </label>
                  <label>
                    <span>Nhà xuất bản</span>
                    <input
                      onChange={(event) =>
                        setBookForm({ ...bookForm, publisher: event.target.value })
                      }
                      value={bookForm.publisher}
                    />
                  </label>
                  <label className="wide">
                    <span>Mô tả</span>
                    <textarea
                      onChange={(event) =>
                        setBookForm({ ...bookForm, description: event.target.value })
                      }
                      rows={3}
                      value={bookForm.description}
                    />
                  </label>
                  <button className="primary-button wide" disabled={isSavingBook} type="submit">
                    <span>{editingBookId ? '✓' : '+'}</span>
                    {isSavingBook ? 'Đang lưu...' : editingBookId ? 'Lưu thay đổi' : 'Thêm vào kho'}
                  </button>
                </form>
              </section>
            </aside>
          </section>
        ) : null}

        {activeView === 'circulation' ? (
          <section className="two-column-view">
            <div className="panel circulation-panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">Circulation</p>
                  <h2>Quầy mượn trả</h2>
                </div>
                <div className="segmented-control" role="group">
                  <button
                    className={loanForm.type === 'borrow' ? 'active' : ''}
                    onClick={() => setLoanForm({ ...loanForm, type: 'borrow', dueDate: nextDueDate() })}
                    type="button"
                  >
                    Mượn
                  </button>
                  <button
                    className={loanForm.type === 'return' ? 'active' : ''}
                    onClick={() => setLoanForm({ ...loanForm, type: 'return' })}
                    type="button"
                  >
                    Trả
                  </button>
                </div>
              </div>

              <form className="loan-form" onSubmit={handleLoanSubmit}>
                <label>
                  <span>Độc giả</span>
                  <select
                    onChange={(event) => setLoanForm({ ...loanForm, userId: event.target.value })}
                    value={effectiveLoanUserId}
                  >
                    {users.map((user) => (
                      <option key={user.crf11_useraccountid} value={user.crf11_useraccountid}>
                        {user.crf11_fullname ?? user.crf11_username ?? 'Độc giả'}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Sách</span>
                  <select
                    onChange={(event) => setLoanForm({ ...loanForm, bookId: event.target.value })}
                    value={effectiveLoanBookId}
                  >
                    {textbooks.map((book) => (
                      <option key={book.crf11_textbookid} value={book.crf11_textbookid}>
                        {book.crf11_title ?? 'Chưa đặt tên'}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Hạn trả</span>
                  <input
                    disabled={loanForm.type === 'return'}
                    onChange={(event) => setLoanForm({ ...loanForm, dueDate: event.target.value })}
                    type="date"
                    value={loanForm.dueDate}
                  />
                </label>

                <div className="loan-summary">
                  <div>
                    <span>Tồn kho</span>
                    <strong>
                      {loanBookStock ? `${loanBookStock.remaining}/${loanBookStock.total}` : '0/0'}
                    </strong>
                  </div>
                  <div>
                    <span>Độc giả</span>
                    <strong>{selectedLoanUser?.crf11_class || 'Chưa có lớp'}</strong>
                  </div>
                </div>

                <button className="primary-button" disabled={isLoanBusy} type="submit">
                  <span>{loanForm.type === 'borrow' ? '+' : '✓'}</span>
                  {isLoanBusy ? 'Đang ghi...' : loanForm.type === 'borrow' ? 'Ghi mượn sách' : 'Ghi trả sách'}
                </button>
              </form>
            </div>

            <div className="panel history-panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">Timeline</p>
                  <h2>Giao dịch gần đây</h2>
                </div>
                <span className="muted-count">{loanRecords.length} mục</span>
              </div>

              {loanRecords.length === 0 ? (
                <div className="empty-state">Chưa có giao dịch trong phiên này.</div>
              ) : (
                <div className="timeline">
                  {loanRecords.map((record) => (
                    <article className="timeline-row" key={record.id}>
                      <span className={record.type === 'borrow' ? 'loan-dot borrow' : 'loan-dot return'} />
                      <div>
                        <strong>{record.bookTitle}</strong>
                        <p>
                          {record.type === 'borrow' ? 'Mượn bởi' : 'Trả bởi'} {record.userName}
                        </p>
                        <small>
                          {formatDate(record.createdAt)} · Hạn {formatDate(record.dueDate)} · Còn{' '}
                          {record.quantityAfter}
                        </small>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : null}

        {activeView === 'members' ? (
          <section className="two-column-view members-view">
            <div className="panel members-panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">Members</p>
                  <h2>Tài khoản độc giả</h2>
                </div>
                <select
                  aria-label="Lọc theo vai trò"
                  onChange={(event) => setRoleFilter(event.target.value as RoleFilter)}
                  value={roleFilter}
                >
                  <option value="all">Tất cả</option>
                  <option value="admins">Quản trị</option>
                  <option value="readers">Độc giả</option>
                </select>
              </div>

              <div className="user-table">
                {filteredUsers.map((user) => (
                  <article className="user-row" key={user.crf11_useraccountid}>
                    <div className="avatar">{getBookInitials(user.crf11_fullname ?? user.crf11_username)}</div>
                    <div>
                      <strong>{user.crf11_fullname || 'Chưa có tên'}</strong>
                      <p>{user.crf11_emailaddress || user.crf11_username || 'Chưa có email'}</p>
                    </div>
                    <span>{user.crf11_class || 'Không lớp'}</span>
                    <span className={user.crf11_role === 0 ? 'role-pill admin' : 'role-pill'}>
                      {user.crf11_role === 0 ? 'Admin' : 'User'}
                    </span>
                    <button onClick={() => void handleToggleUserStatus(user)} type="button">
                      {user.crf11_status === 1 ? 'Kích hoạt' : 'Tạm khóa'}
                    </button>
                  </article>
                ))}
              </div>
            </div>

            <div className="panel form-panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">Account</p>
                  <h2>Thêm độc giả</h2>
                </div>
              </div>

              <form className="form-grid" onSubmit={handleUserSubmit}>
                <label className="wide">
                  <span>Họ tên</span>
                  <input
                    onChange={(event) => setUserForm({ ...userForm, fullName: event.target.value })}
                    value={userForm.fullName}
                  />
                </label>
                <label>
                  <span>Username</span>
                  <input
                    onChange={(event) => setUserForm({ ...userForm, username: event.target.value })}
                    value={userForm.username}
                  />
                </label>
                <label>
                  <span>Lớp</span>
                  <input
                    onChange={(event) => setUserForm({ ...userForm, className: event.target.value })}
                    value={userForm.className}
                  />
                </label>
                <label>
                  <span>Email</span>
                  <input
                    onChange={(event) => setUserForm({ ...userForm, email: event.target.value })}
                    type="email"
                    value={userForm.email}
                  />
                </label>
                <label>
                  <span>Điện thoại</span>
                  <input
                    onChange={(event) => setUserForm({ ...userForm, phone: event.target.value })}
                    value={userForm.phone}
                  />
                </label>
                <label>
                  <span>Vai trò</span>
                  <select
                    onChange={(event) => setUserForm({ ...userForm, role: event.target.value as '0' | '1' })}
                    value={userForm.role}
                  >
                    <option value="1">User</option>
                    <option value="0">Admin</option>
                  </select>
                </label>
                <label>
                  <span>Trạng thái</span>
                  <select
                    onChange={(event) =>
                      setUserForm({ ...userForm, status: event.target.value as '0' | '1' })
                    }
                    value={userForm.status}
                  >
                    <option value="0">Active</option>
                    <option value="1">Inactive</option>
                  </select>
                </label>
                <button className="primary-button wide" disabled={isSavingUser} type="submit">
                  <span>+</span>
                  {isSavingUser ? 'Đang lưu...' : 'Thêm độc giả'}
                </button>
              </form>
            </div>
          </section>
        ) : null}

        {activeView === 'insights' ? (
          <section className="insights-view">
            <div className="panel insight-hero">
              <div>
                <p className="eyebrow">Insights</p>
                <h2>{stats.availabilityRate}% kho sách đang sẵn sàng</h2>
                <p>
                  {stats.availableCopies} bản có thể mượn, {stats.borrowedCopies} bản đang rời kệ.
                </p>
              </div>
              <div className="availability-ring" style={{ '--rate': stats.availabilityRate } as CSSProperties}>
                <span>{stats.availabilityRate}%</span>
              </div>
            </div>

            <div className="insight-grid">
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">Danh mục</p>
                    <h2>Phân bổ sách</h2>
                  </div>
                </div>
                <div className="bar-list">
                  {categoryBreakdown.map((item) => (
                    <article key={item.value}>
                      <div>
                        <strong>{item.label}</strong>
                        <span>{item.titles} đầu sách · {item.copies} bản</span>
                      </div>
                      <div className="bar-track">
                        <span style={{ width: `${Math.max(8, item.ratio)}%` }} />
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">Ưu tiên</p>
                    <h2>Cần bổ sung</h2>
                  </div>
                </div>
                {lowStockBooks.length === 0 ? (
                  <div className="empty-state">Không có sách thiếu tồn kho.</div>
                ) : (
                  <div className="compact-list">
                    {lowStockBooks.map((book) => {
                      const stock = getStockInfo(book)
                      return (
                        <article key={book.crf11_textbookid}>
                          <strong>{book.crf11_title}</strong>
                          <span>
                            {stock.remaining}/{stock.total} bản · {getCategoryLabel(book)}
                          </span>
                        </article>
                      )
                    })}
                  </div>
                )}
              </section>
            </div>
          </section>
        ) : null}
      </section>
    </main>
  )
}

export default App
