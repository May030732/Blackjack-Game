#  Blackjack Game

A full-stack Blackjack game developed as an Object-Oriented Programming final project at Feng Chia University.

This project combines Java, Spring Boot, SQLite, and web development technologies to provide an interactive Blackjack game with user authentication, virtual chip management, and game history tracking.

##  Features

- Interactive Blackjack gameplay
- Member registration, login, and logout
- Guest mode
- Virtual chip and betting management
- Hit, Stand, Double, and Surrender actions
- Automated dealer logic
- Automatic score calculation and result determination
- Game history storage and retrieval
- Game history search by player name
- Session-based authentication
- Input validation and exception handling

##  Tech Stack

| Category | Technologies |
| --- | --- |
| Frontend | HTML, CSS, JavaScript |
| Backend | Java, Spring Boot |
| Database | SQLite |
| Database Connectivity | JDBC |
| API | RESTful API |
| Build Tool | Maven |
| Version Control | Git, GitHub |

##  System Architecture

The application follows a layered architecture that separates
the user interface, request handling, game logic, and database
operations to improve maintainability and scalability.

```mermaid
flowchart TD
    A[Frontend - HTML / CSS / JavaScript]
    B[REST API / Controller]
    C[Model / Game Logic]
    D[Repository]
    E[(SQLite Database)]

    A <-->|HTTP / JSON| B
    B <--> C
    B <--> D
    D <--> E
```

- **Frontend:** Handles the user interface, player interactions,
  and data visualization.
- **Controller:** Processes HTTP requests and returns API responses.
- **Model:** Defines game objects, rules, and core game logic.
- **Repository:** Handles database queries and data persistence.
- **Database:** Stores player information and game history records.

##  Object-Oriented Programming

This project applies fundamental object-oriented programming
principles to improve code reusability, maintainability,
and extensibility.

| OOP Concept | Implementation |
| --- | --- |
| Encapsulation | Protects internal data and validates bets, chip balances, and game states |
| Abstraction | Defines common player actions through abstract classes |
| Inheritance | Allows subclasses to reuse shared behavior and implement specific actions |
| Polymorphism | Executes different implementations through abstract class and interface references |
| Interface | Defines common contracts and reduces dependencies between classes |
| Exception Handling | Handles invalid inputs and unsupported operations |

##  Database Design

SQLite is used to store player information and game history.
Database operations are implemented using JDBC.

### Players

Stores player information and provides a unique user ID (UID)
for identifying each player.

### Game History

Stores the following information for each recorded game:

- Player UID
- Bet amount
- Player score
- Dealer score
- Game result
- Chip change
- Played time

The system associates players with their game history using
UIDs and supports searching historical records by player name.

##  Project Structure

```text
Blackjack-Game/
├── UI_Demo/
├── src/
│   └── main/
│       ├── java/
│       │   └── blackjack/
│       │       ├── controller/
│       │       ├── model/
│       │       └── repository/
│       └── resources/
│           └── static/
├── Start_Blackjack.bat
├── mvnw
├── mvnw.cmd
└── pom.xml
```

##  Getting Started

### Prerequisites

- Java JDK 21
- Git
- A modern web browser

### 1. Clone the Repository

```bash
git clone https://github.com/May030732/Blackjack-Game.git
cd Blackjack-Game
```

### 2. Run the Application

For Windows (PowerShell):

```powershell
.\mvnw.cmd spring-boot:run
```

For macOS or Linux:

```bash
./mvnw spring-boot:run
```

Alternatively, Windows users can launch the application
using `Start_Blackjack.bat`.

### 3. Open the Application

Game:

http://localhost:8080/

Game History:

http://localhost:8080/history.html

##  Team Collaboration

This project was developed by a team of five students.

The development responsibilities included:

- Game logic and rule implementation
- Frontend development and UI design
- Backend development using Spring Boot
- RESTful API development
- SQLite database design and integration
- User authentication and session management
- Game history management
- Frontend and backend integration
- System testing and debugging
- UML diagrams and technical documentation

##  Learning Outcomes

Through this project, we gained practical experience in:

- Object-oriented software design
- Full-stack web development
- RESTful API design and implementation
- Relational database management
- Frontend and backend integration
- Software debugging and problem-solving
- Team collaboration and Git version control

This project demonstrates how object-oriented programming
principles can be applied to a full-stack software application.

##  Academic Information

- **University:** Feng Chia University
- **Department:** Information Engineering and Computer Science
- **Course:** Object-Oriented Programming
- **Project Type:** Final Team Project
- **Team Size:** 5 members

---

Developed by students at Feng Chia University.
