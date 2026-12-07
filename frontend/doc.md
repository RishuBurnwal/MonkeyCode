# MonkeyCode AI front-end usage documentation

This document is based on the current `frontend` source code and describes the pages, entrances and interactions that have been implemented on the front end.

If the document and page behavior are inconsistent, the following source code shall prevail:

- Routing entrance: `frontend/src/App.tsx`
- Page component: `frontend/src/pages/**`
- Key interactive components: `frontend/src/components/**`

---

## 1. Product and page entrance

### 1. Current front-end coverage capabilities

The current front-end has covered the following capabilities:- Official website homepage and public introduction page
- Ordinary user login and console
- Intelligent task creation, execution, questioning, context management, file viewing and online preview
- Project collaboration, requirements management and automatic review
- Git review bot
- Independent development environment, terminal, file management, port management and remote assistance
- Developer Plaza content browsing and publishing
-Enterprise management backend

### 2. Main routing- Home page: `/`
- Login page: `/login`
- Retrieve password: `/findpassword`
-Reset password: `/resetpassword?token=...`
- Developer Plaza: `/playground`
- Publish square content: `/playground/create`
- Privacy Policy: `/privacy-policy`
- User Agreement: `/user-agreement`
- Product introduction PPT: `/ppt/` or `/ppt/index.html`
- Public task jump entrance: `/tasks/public?id=...`
- Ordinary user console: `/console`
- New mission page: `/console/tasks`
- Mission details page: `/console/task/:taskId`
- Project page: `/console/project/:projectId`
- Git robot: `/console/gitbot`
- IDE auxiliary tool: `/console/ide`
- Independent terminal page: `/console/terminal?envid=...`
- Independent file management page: `/console/files?envid=...&path=...`
- Remote assistance page: `/sharedterminal?id=...`
- Enterprise management background: `/manager`

### 3. Home navigationThe top navigation of the home page currently contains:

-`Introduction`
-`Plaza`
- `Documentation` / `Use Documentation`
- `Open Source`/GitHub entrance
- Display `Console` / `Enter Console` when logged in
- Display `Register`, `Start Now` when not logged in

Description:

- `Document` / `Use Document` currently jumps to the external document station: `https://monkeycode.docs.baizhi.cloud/`
- `Open Source` / GitHub Current jump: `https://github.com/chaitin/MonkeyCode`
- If the URL contains `?ic=...` when accessing the homepage, the front-end will write the invitation code into `localStorage`, and the registration login portal will carry the invitation ID.
- Mobile navigation is stored in the drawer menu### 4. Home page contentThe homepage currently uses `TerminalNativePage`, and the main blocks include:- Hero: Introduction to `MonkeyCode` online AI development platform
- Functions and features: Free to use, cloud development environment, mainstream models, mobile support, open source, privatized offline deployment
- Usage scenarios: mini games, demand development, security review, graduation thesis, data analysis, technical research, etc.
-Comparison of capabilities with other coding tools
- Real user reviews
- Packages and fees
- Earn and recharge points for free
- Open source version and team version entrance
- FAQ
- Get started at the bottom and GitHub portal

### 5. Package and points entrance

The packages displayed on the homepage include:- `Basic Edition`: Free, 1 concurrent task, cloud development environment 1C / 4GB, registration will give you 5000 points
- `Professional Edition`: 10,000 points/month, 3 concurrent tasks, cloud development environment 2C/8GB, 2,000 points awarded daily
- `Ultimate Edition`: 100,000 points/month, 3 concurrent tasks, cloud development environment 2C/8GB, 30,000 points awarded daily

The homepage also displays:

- Sign up and get 5,000 points
- 5000 points will be awarded for every new user invited
- Continuously earn points by checking in every day
- Share usage stories to earn event points
- Recharge levels: ¥50 / 10,000 points, ¥200 / 50,000 points, ¥1,000 / 300,000 points

### 6. Client download

The `downloads` component is still retained in the code and supports display:

- Windows
- macOS
- Android
-iOSDownload unified jump:-`https://github.com/chaitin/MonkeyCode/releases` However, the current homepage actually renders the new version of `TerminalNativePage`, and the download block of the old version of the client is no longer directly displayed.

### 7. Footer and Legal Page

The public page footer contains:

- Product documentation
-Technical Forum
- Open source warehouse
- Model Square
- Changting Technology
- Changting Baizhiyun
- Privacy Policy
-User Agreement
-ICP filing link
- WeChat group, Feishu group, DingTalk group QR code

Legal pages include:

- `/privacy-policy`: Privacy Policy, last updated on `2026-03-24`
- `/user-agreement`: User Agreement, last updated on `2026-03-24`

The top navigation of the legal page will switch to two entrances: `Privacy Policy` and `User Agreement`.### 8. Product introduction PPT`frontend/public/ppt/index.html` is a static product introduction PPT based on Reveal.js.After deployment, it can be accessed through the following path:

-`/ppt/`
-`/ppt/index.html`

Content topics include:

- MonkeyCode AI product positioning
- Closed loop of requirements, design, coding and review
- Smart tasks, project collaboration and automatic reviews
- Multiple models, custom images, own hosts and message notifications
- Enterprise management backend, developer square and open source community

Description:

- This PPT uses CDN to load Reveal.js, theme styles and fonts
- This is a static introduction page, not routed through React
- The current file is not `.pptx`, but an HTML presentation

---

## 2. Login and account

### 1. Login page

Login page path:

-`/login`

The page contains two tabs:

-`Normal user`
-`Team Admin`The bottom of the login page requires you to check and agree:-`User Agreement`If the protocol is not checked, ordinary user OAuth login, quick registration, account and password login, and team administrator login will all be blocked.

### 2. Ordinary user login

By default, the Ordinary User tab displays the login method selection first:

-`Baizhiyun Login - Recommended`
-`Account and password login`
-`Quick registration`

Description:

- `Baizhiyun Login - Recommended` and `Quick Registration` both jump to the backend login entrance `/api/v1/users/login?redirect=&inviter_id=...`
- If the invitation code has been saved on the homepage or registration portal, the login portal will carry `inviter_id`
- `Account and password login` will switch to the email/password form

Account and password login support:

- Enter email and password
- Password plain text/hidden switch
- Verification code before logging in
- Locally remember the last entered email and password
-`Retrieve password`After successful login as an ordinary user, enter:

-`/console/`### 3. Team administrator loginTeam admin login form supports:

- Enter email and password
- Password plain text/hidden switch
- Verification code before logging in
- Locally remember the last entered email and password

After the team administrator successfully logs in, enter:

-`/manager/`

There is currently no separate entry for `retrieve password` under the Team Admin tab.

### 4. Retrieve password

Password retrieval page path:

-`/findpassword`

Operation process:

1. Enter email address
2. Complete verification code verification
3. Send password reset email after submission

### 5. Reset password

Reset password page path:

-`/resetpassword?token=...`

The page will first read the account information according to `token`, and then ask for input:

- new password
-Confirm passwordFront-end verification:- The two passwords must be consistent
- Password length must be at least 6 charactersAfter the reset is successful, the user will be prompted and returned to the home page.

---

## 3. Ordinary user console

### 1. Default entrance

After logging in, accessing `/console` will automatically jump to:

-`/console/tasks`

The console layout is currently:- left sidebar
- Top breadcrumbs and operation area
- Main content area

The top area contains:

- Breadcrumbs
- Free model usage tips
-`Get points`
-`Refresh`

### 2. Free model usage tips

The free model prompt at the top will display the daily usage of the platform’s shared free model pool.Current implementation:- 50 billion tokens will be given away for free at 10 a.m. every day
- Shared by all users
- Select models marked with `free` to use free credits
- After the free quota of the day is exhausted, points will be deducted according to the normal model price for model calls.
- The front end requests `/api/v1/users/free-model-pool/usage` every 30 seconds

### 3. Get points

The top `Get Points` will open a pop-up window, currently listed:

- Invitation to register: `+5,000 points/person`
- Call for submissions: `10,000 - 100,000 points`
- Recharge points: credit immediately
- Daily check-in: `+100 points/day`
- Community activities: irregular rewards

Among them:

- `Go to invite friends` and `Go to recharge` will open the wallet of `My Points`
- `Join the community exchange group` will open the technical exchange group pop-up window
- Paper submissions will jump to the external activity rules document

### 4. Left sidebarThe sidebar contains:- Top MonkeyCode logo
- List of unattributed tasks and projects
-`Sign in to receive points`
-`Technical Exchange Group`
-`Configuration`
- Current user and points entry

Task and project area support:- View unattributed tasks
- Click `Start task` to open the quick task creation pop-up window
- Expand/Collapse `Historical Missions`
- Click `See more` to enter `/console/tasks`
- View project list
- Click on the project to enter the project page
- Click `+` on the project to directly start the project task
- Click `Add Project` to create a project
- Refresh projects, unowned tasks and historical tasks every 30 seconds

Task entries support:

-Enter task details
-Modify task name
- Execute `terminate task` on waiting/running tasks
-Delete tasks

When collapsing the sidebar:

- Display `empty project`
- Display `Project List` or `Create Project`

### 5. Create projectCreating a project currently does not allow you to freely enter the warehouse address, but instead:1. Enter the project name
2. Select an identity from the bound Git identities
3. Select a repository from the list of authorized repositories accessible by this identity

If the Git identity has not been bound yet, a pop-up window will prompt you to complete the binding in `configuration` first.

### 6. Technical exchange group

Both the sidebar `Technical Exchange Group` and the top `Get Points` pop-up window can open the community entrance.

Currently showing:

- WeChat group QR code
- Feishuqun QR code
- DingTalk group QR code

### 7. Sign in

If you have not checked in for the day, the sidebar will display `Sign in to receive points`.

Current implementation:- Verify the verification code first after clicking
- Successfully sign in to get 100 points
- Refresh balance wallet and check-in status after success
- If you have already signed in on the day, the sign-in entry in the sidebar will not be displayed.

---## 4. Wallets, packages and points

### 1. Wallet entrance

The user portal at the bottom of the sidebar is also displayed:

-User avatar and nickname
- Current package abbreviation
- Total number of points currently available

Currently available points = `long term points` + `today points`.

After clicking it, the wallet pop-up window contains 5 partitions:

-`My Account`
-`My Package`
-`My Points`
-`Points record`
-`Model Pricing`

### 2. My Account

`My Account` main display:

- User avatar, nickname, email
- Current package
-available points
-Belong to the team or personal space

Account operations include:- Modify avatar
-Modify nickname
-Bind email
-Change password/set password
- Log outAdditional instructions:- The avatar must be a picture file
- When changing the password for an account that already has a password, you need to enter the current password.
- When setting/modifying user passwords, the front-end requires the new password to be at least 8 characters long
- Binding email will send binding email

### 3. My package

The package page currently displays:

-`Basic Edition`
-`Professional Edition`
-`Ultimate Edition`

Basic version:

- free
- Concurrent task limit: 1 task
- Daily points: None

Professional version:

- Price: 10,000 points/month
- Concurrent task limit: 3 tasks
- 2,000 bonus points every day
- Daily points are only valid on that day and are not accumulated.

Ultimate version:- Price: 100,000 points/month
- Concurrent task limit: 3 tasks
- 30,000 points awarded daily
- Daily points are only valid on that day and are not accumulated.

Package operation:- When a non-team user has subscribed to a premium package, the expiration time and automatic renewal switch are displayed at the top
- You can directly activate the professional version or ultimate version
- A confirmation box will pop up before activation
- Refresh wallet, package status and transaction records after successful activation
- If the current version is the flagship version, the button to activate the professional version will no longer be displayed.

### 4. My points

`My Points` currently contains:

-Current points available
-Invite registration
- Community activities
- Daily check-in
- Redeem points

The currently available points are split into:

-`Long term points`
-`Today’s points (automatically cleared in the early morning)`Recharge:- Click `Recharge` to open the recharge pop-up window
- Select the recharge level and click `Confirm recharge`
- The front end requests the payment link from the back end
- After the request is successful, the payment page will be opened in a new tab.

Fixed recharge level:

- `10,000 points`, price `¥50`
- `50,000 points`, price `¥200`, original price `¥250`, page marked `20% off`
- `300,000 points`, price `¥1000`, original price `¥1500`, page marked `6.7 discount`

Invite registration:- The system generates a personal invitation link: `https://monkeycode-ai.com/?ic=currentuserID`
- Clicking `Copy invitation link` will copy the full link
- After the friend registers through this link, the inviter will receive `5000 points`
- Support expanding to view the list of recently invited users
- The first 20 invitation records requested for the first timeDaily check-in:- You can check in once per day
- Earn 100 points each time
- Sign-in can also be initiated in the wallet

Redeem points:

- Enter the redemption code and click `Redemption`
- Pressing Enter will also trigger redemption
- Refresh balance wallet after successful exchange

### 5. Points record

`Points record` is used to view the points flow.

Current implementation:

- 20 records in a single request
- Support scrolling to load more
- The forward record is displayed as `+points`
- The consumption record is displayed as `-points`

Common record types include:-`New user registration bonus`
-`Receive via redemption code`
-`Invitation registration bonus`
-`Daily sign-in rewards`
-`Package upgrade refund`
-`Wallet issuance on the same day`
-`Recharge Points`
-`Development environment consumption`
-`Large model consumption`
-`MCP tool consumption`
-`Redeem Professional Edition`
-`Professional version automatically renews`
-`Redeem Ultimate Edition`
-`Ultimate version automatically renews`

### 6. Model Pricing

The `Model Pricing` page is used to show the relationship between different models and point consumption.

Current display fields:- model name
- Points consumed per million tokens
- Code ability points
- Tags

Support sorting:

- Ranking by cost performance
- Sorting of coding abilities
- Sort by name

The current built-in model price list is from `frontend/src/utils/common.tsx` to `modelPricingList`:- `minimax-m2.7`: 200 points, tag `free`
- `qwen3.5-plus`: 120 points, tag `free`
- `gpt-5.5`: 1000 points, tag `latest`, `very strong`
- `gpt-5.4`: 600 points, tag `strong ability`
- `gpt-5.2`: 400 points
- `gpt-5.3-codex`: 400 points, tag `strong capability`, `cost-effective`
- `glm-5.1`: 600 points
- `glm-5`: 400 points
- `glm-4.7`: 200 points, label `price/performance`
- `kimi-k2.6`: 700 points, tags `new`, `strong ability`
- `qwen3-max`: 400 points
- `qwen3.6-plus`: 200 points, tag `price/performance`
- `kimi-k2.5`: 400 pointsDescription:- Models marked as `free` will be given priority to use the platform shared free model pool
- When the free shared quota is exhausted, points will be deducted according to the normal price of the model.

---

## 5. Intelligent tasks

### 1. New task page

New task page path:

-`/console/tasks`

The page consists of two parts:

-Task input area above
- List of task cards below

Page title:

-`MonkeyCode Smart Task`

### 2. Create tasks#### Task input

The main input box supports:

-Enter natural language requirements
-Voice input

The current input box does not handle `Enter` submission separately in the code. The task is mainly created by clicking `Execute`.

#### Task type

There are currently three types:

-`Develop`
-`Design`
-`review`

Description:- `Development`: Perform development and coding tasks according to needs
- `Design`: Carry out architectural design and output technical solutions and design documents
- `review`: Review code, identify risks, and make suggestions for improvements

#### Code source

`code` menu currently supports three sources:

-`ZIP file`
-`My Warehouse`
-`Other repositories`

`ZIP file`:

- Only accept `.zip`
-Maximum file size 10MB
- Upload to object storage first, and then use it as the source of code for this task

`My repository`:-Group display by bound Git identity
- Supports GitHub App, Gitee, Gitea, GitLab OAuth identities
- Supports searching warehouses under each identity
- Support refreshing the authorized warehouse list under a single identity
- Automatically associate the corresponding Git credentials after selecting the warehouse
- If there is no optional Git identity, you will be prompted to set up binding

`Other warehouse`:- Manually enter the complete warehouse address
- Press Enter to confirm
- The following shows the historical warehouse addresses summarized from the task list
- If the manually entered warehouse address matches the identity-bound `base_url`, you can select the corresponding identity when confirming the parameters; otherwise, you can remain anonymous

#### Skills

The `Skills` button will open the skill selection panel.

Current implementation:- Pull skill list from backend
-Display by tags
-Support multiple selections
- Some default skills cannot be canceled
- The number of selected skills is displayed on the button

#### Parameter confirmation before executionAfter clicking `execution`, the `task parameter` pop-up window will open.

Current pop-up fields include:

- Large model
- Warehouse branch
- Warehouse identity credentials

Only sub-accounts are additionally displayed:

-Host
-System imageAdditional instructions:- The warehouse selected from `My Warehouse` will no longer be repeatedly asked to select identity credentials.
- Repository branches and repository credentials are not displayed when using ZIP code sources
- The currently created task is fixed to use `OpenCode`
- If the platform built-in model is selected, the platform built-in host will be forced to be used.
- When the task is created, the fixed resources are 2-core CPU, 8GB memory, and 3-hour life cycle
- The last selected large model, host, and image will be written into the local parameter cache and reused when creating subsequent tasks.
- Help button next to large model field to open `Model Pricing`

#### Concurrency limit

If the backend returns a concurrency limit error, a concurrency limit prompt box will pop up.The pop-up window will:- List currently running or waiting tasks
- Allows direct termination of these tasks
- Provide basic version users with access to upgrade to professional or ultimate versions

### 3. Quick start task pop-up window

Sidebar `Start Task` will open the quick task creation pop-up window.

It is basically the same as the task input capability of the new task page, but the model, host, mirror, branch and other parameters are collected into the `Advanced Options` area.

After the pop-up window is closed, the input content, code source, skill selection and advanced options will be reset.

### 4. Task list

The task list is displayed in the form of cards. Currently, 24 items are loaded on each page, and infinite scrolling is supported.

Card information includes:

-Task name
-Repository name or ZIP file name
-Task status
-Token usage
-Creation timeCurrent task status display:- `finished`: Display `Terminated`
- `error`: Display `Startup failed`
- `pending`: Display `Starting`
- `processing`: Display `Running`

Card support:

- Click on the title to enter the task details
- Modify the task name in the upper right corner menu
- Execute `terminate` on waiting/running tasks
- Execute `Delete` on all tasks
- Hover to view detailed information such as task name, task content, task status, task type, code warehouse, code files, warehouse branches, development tools, large models, creation time, etc.

---

## 6. Task details page

### 1. Path-`/console/task/:taskId`

### 2. Page structure

The current task details page mainly consists of the following areas:

- Top status and toolbar
-Central message area
- File panel on the right
- Bottom terminal panel
- Online preview pop-up window

Top buttons currently include:

-`Terminal`
-`File`
-`Preview`Description:- The `file` button will display the current number of changed files
- The `preview` button will display the number of previewable ports currently discovered
- When the task is not running, these three buttons are disabled

### 3. Top model and context

The current task model is displayed on the top left side and supports switching models when the task can be input.

Switch model process:

1. Click the current model drop-down menu
2. Select the target model
3. Pop up confirmation box
4. After confirmation, switch the model through the mission control connection

The top also shows:

-Cumulative consumption of tokens
- Context usage progress

When context usage information is available, click the progress circle to open the context popup.

Contextual pop-ups support:- `Compact context`: Send `/compact` to the current task
- `Reset context`: Restart the session and clear the current context after confirmation### 4. Environment preparation status

If the development environment corresponding to the task is not ready yet, the preparation view will be displayed in the main area.

Currently displayed:

- Development environment status description
-Latest environmental condition message

This part not only covers the creation, but also covers the failure status of some environments.

### 5. Message area

The message area is used to display complete task dialogue and tool execution information.

Support:- Automatically attach real-time message streams to running tasks
- Load historical round messages
- Loading history round by round via `Loading history messages` / `Loading more`
- Automatic scroll to bottom
- Scroll to top/bottom with one click
-Show planning step blocks
- Display floating error details for message errors
- Provide `try-to-repair` to the failure message, which will reload the session and send the continue execution command

If the task has ended and there are no real-time streaming messages, the page will automatically load the historical rounds.

### 6. Talk to AI

When the task is running and the current flow is not executed, the input box is displayed at the bottom.

The input area supports:

- `Enter` Send
- `Shift + Enter` line feed
-Voice input
- Slash command insertionThe slash command comes from the `availableCommands` returned by the live connection.While executing:- The text input box will be hidden
- The page displays the current time taken
- The send button is switched to the stop button to send a cancel command

When the task is no longer running, the bottom shows:

-`The mission has ended`

### 7. AI reverse question

The task message flow supports `ask_user_question` type messages.

The current implementation supports:

-Multiple choice questions
-Multiple choice questions
- Customized supplementary answers
- Submit answers directly in the message card

If the question comes from a historical message, or the live connection has been closed, the question will be marked as expired and answers can no longer be submitted.

### 8. File panel

After clicking `File` at the top, the file panel will expand on the right.

The file panel contains two modes:

-`Directory`
-`Change`

#### Directory modeSupport:- Browse the task workspace file tree
- Expand/collapse directory
- Open text files for read-only preview
-Refresh file tree
-Create file in current directory
-Create directory
-Upload files
-Copy files
- Move files/directories
- Download files/directories
- Delete files/directories

Additional instructions:

- File preview is read-only
- Preview is not supported for files over 100KB
- Binary files do not support preview

#### Change mode

Support:

- View a list of all changed files
- Display the number of new/deleted rows
- Click on an individual file to view the Diff
-Diff is displayed in columns

### 9. Terminal panel

After clicking `Terminal` at the top, the terminal area will expand at the bottom of the page.Terminal area supports:- View the list of terminal sessions of the current task-bound development environment
- Create a new terminal session
- Switch terminal sessions
-Refresh session list
- Close the terminal session
- View connection status icon

### 10. Online preview

Clicking on `Preview` at the top will open the online preview pop-up window.

Pop-up window support:

- List discovered listening ports
-Refresh port list
- Direct access when the port already has an accessible address
- Display error or temporarily inaccessible status when the port is inaccessible

Description:

- The preview in the task details page is mainly responsible for display and access
- Port opening, closing and whitelist editing are completed in `Online Preview/Port Management` on the independent terminal page

---

## 7. Git robot/code review### 1. Path-`/console/gitbot`Currently, this page does not have a fixed sidebar entrance and requires direct access to the address.

### 2. Page tab

The page contains two tabs:

-`Review task`
-`robot`

### 3. Review tasks

`Review Tasks` page supports:

- View the list of review tasks triggered by the bot
- 24 items per page and supports infinite scrolling
-Show task status
- Show associated platform robots
- Click on the title to jump to the corresponding PR / MR page
- Manually refresh the list

Provided in empty state:

-`Refresh`
-`How to use? `

### 4. Robot

`robot` page supports:

-Create review bots
- View webhook information
- Modify the robot
- Modify viewing permissions
- Delete bots

Need to fill in when creating a robot:

- Remarks
-Host
- Git platform
- Access Token

After successful creation, the page will automatically pop up Webhook information, including:

- Webhook address
- Secret Token### 5. View permissionsRobot `Permissions` pop-up window supports:

- Select team members
- After saving, these members can see the tasks performed by the robot

---

## 8. Project collaboration

### 1.Path

-`/console/project/:projectId`

If the project data is abnormal and there is no bound warehouse, the `project exception` empty status will be directly displayed.

### 2. Project header

Project header display:

- Project name
- Item description or `Unbound warehouse`
- Automatic Review status
-`Start AI`
-More menus

More menus include:

-Modify name
- environment variables
- Development image
- Remove items

### 3. Automatic Review

Clicking `Auto Review is not enabled / Automatic Review is enabled` will open the configuration pop-up window.

Current pop-up capabilities:

- View project name
- Toggle automatic review switchAfter opening, the front-end description is:- Automatically configure warehouse Webhook
- Automatically start the Review task when a new PR/MR is submitted

### 4. Start AI`Start AI` on the project page will open the project-specific task pop-up window.

Currently configurable:

- Project
- Code repository branch
- Large model
- Mission content

Additional instructions:

- If the project platform is internal, the code repository branch will not be displayed
- For ordinary Git platforms, the branch list will be pulled first
- If obtaining the branch list fails, you can manually enter the branch
- Create development tasks associated with the current project after submission
- Project task life cycle is 2 hours

### 5. Project page tab

The current project page has three fixed tabs:

-`Information`
-`Requirements`
-`Task`

#### Information

The `info` tab contains:1. Project file browser
2. Project root directory `README.md` automatically loads and rendersProject File Browser supports:

- Browse the project repository file tree
- Switch views by branch
- Open file for read-only preview
- Jump to visit the original warehouse

Additional instructions:

- This is a repository browser, not a writable file manager in a development environment
- README will give priority to `main`, followed by `master`, otherwise use the first branch after sorting
- If there is no `README.md` in the warehouse root directory, the page will display `No document`

#### Requirements

`Requirements` page label supports:

- Filter by status
- Filter by priority
-Create requirements
- View requirement details

Status filters include:

- All status
- not completed
- Completed
- Closed

Priority filters include:

- All priorities
-high
- Medium
-lowThe current fields when creating a requirement are:

- Requirement title
- Original requirement description (Markdown)Requirement details pop-up window supports:

- Click the title directly to edit the title
- View/edit original requirements document
- View/edit technical solution documents
-Modify status
-Modify priority
- View the creator
- View creation time

More operation support:

- Start design task
- Start development tasks
-Delete requirement

The design task will automatically generate a design plan based on the requirements document.

When starting a design task/development task you need to select:

- Work branches, except internal projects
- AI large model

After confirmation, a task with a 2-hour life cycle will be created and jump to the task details page.

Development tasks are automatically generated based on requirements documents and design documents.#### TaskThe `Task` tab displays the list of task cards under the current project.

Support:- View task details
-Infinite scroll loading
-Modify task name
-Delete tasks

There is no separate task termination operation on the current project task tab.

---

## 9. Configuration

The configuration is opened through `configuration` at the bottom of the left sidebar of the normal user console.

The current configuration pop-up window has 7 fixed partitions:

-`Git identity`
-`MCP and Tools`
-`AI large model`
-`System Image`
-`Host`
-`Development environment`
-`Notification`

### 1. Git identity

Currently supported binding methods include:

- GitHub App installation binding
- Gitee OAuth binding
- Gitea OAuth binding
- GitLab OAuth binding
- Manually enter GitHub/GitLab/Gitea/Gitee identity

Bound identity supports:

- View platform and address
-Modify
- Remove

When not bound, the page will display the binding card for the corresponding platform.To manually enter your identity, you need to fill in:-Git platform type
- Git platform address
- Access Token
-Username
- Email
- Remarks (optional)

After the GitHub App is installed, the configuration pop-up window will display a successful or failed installation prompt and refresh the identity list.

### 2. MCP and tools

`MCP with tools` is used to manage the MCP server and the tool capabilities it provides.

Currently supported:

- View MCP service list
- View built-in platform MCP services
- Add user MCP server
- Modify user MCP server
- Sync user MCP server
- Delete user MCP server
- View the list of tools under the service
- Enable/disable tools
- View tool description
- Check the tool call price, the unit is `points/time`

When adding/modifying MCP servers you need:

- name
- MCP server address
- HTTP Header (JSON object, optional)Description:- The tool prefix is automatically converted from pinyin / slug to the name
- HTTP Header must be a JSON object
- The platform's built-in MCP service cannot be edited or deleted, but the tool switch can be operated.

### 3. AI large modelModel list supports:

- View interface type
- View attribution type
- Modify private models
- Remove private models
-Add private model

Description:- Public models will be displayed but cannot be modified or removed here
- There is no independent health check button on the ordinary user side and it is set as the default entrance.
- When adding/modifying a private model, you need to select the interface format, fill in the model API address, API Token and model name
- Interface format supports `OpenAI Responses`, `OpenAI Chat`, `Anthropic`
- After filling in the Token, you can pull the model list; if the interface does not return a model, you can also manually enter the model name
- A model health check will be performed before saving, adding/modifying

### 4. System image

Mirror list supports:

- View image comments and image name
- View attribution type
- Modify private image
- Remove mirror
-Add image

Description:- Public images will be displayed but cannot be modified here
- There is currently no image set as the default entry on the ordinary user side.

### 5. Host

Host page supports:

-Generate and copy installation commands
- Bind the Linux host through commands
- View host status and tags
- Check the number of development environments on the host machine
- Modify remarks
- Remove private host

Description:

- Currently, only the team space on the ordinary user side supports binding to the host.
- There is currently no host set as the default entrance on the ordinary user side.

### 6. Development environment

This refers to an independently created and managed development environment, not a temporary interaction area in the task details page.

Support:-Create development environment
- View online/offline environment
- Open terminal
- Open file management
-Renewal
- Remove
- Switch whether to display the offline development environment

Configurable when creating a development environment:

-Host
- Development environment name
- Warehouse address
- Warehouse branch
- Warehouse identity credentials
-System image
- AI large model
-CPU
-memory
- life cycleAdditional instructions:- Currently only the team space supports creating a development environment
- The platform's built-in host currently only allows you to select a life cycle of no more than 3 hours.
- The platform’s built-in host has up to 8-core CPU and 32GB of memory
- CPU/memory options for other hosts are derived from the host specs
- Life cycle options are 1 hour, 2 hours, 3 hours, 6 hours, 12 hours, 1 day, 3 days, 7 days
- The renewal pop-up window currently supports additional 1 / 2 / 3 hours

### 7. Notification

User-level notifications currently support four types of receivers:

- DingTalk Robot
- Feishu Robot
- Enterprise WeChat robot
- Webhook

Each receiver supports:

- name
- Webhook address
- Secret (optional)
-Subscription event type

Possible operations:

-Add
-Edit
-Test sending
- Remove

---## 10. Independent terminal, file management and remote assistance### 1. Independent terminal

Path:

-`/console/terminal?envid=...`

This is a terminal page opened separately for a certain development environment.

Current capabilities include:

- View the development environment name, status, and operating system
- Select an existing terminal connection when entering for the first time
- Create a new terminal connection
- Connect to an existing terminal connection
- Close terminal connection
- Manual reconnect
- Switch terminal color theme
-Open independent file management
- Open port management/online preview
-Initiate remote assistance

The terminal connection selection pop-up window will display:

-Terminal connection ID
-Creation time
- Current number of connections

### 2. Port management`Online preview` in the independent terminal page actually opens the port management pop-up window.Currently supported:- View port list
-Refresh port list
- Open access
- Access open ports
-Copy access address
-Edit whitelist IP
- Close access/recycle port

Additional instructions:

- When opening access, the front end will first try to obtain the current visitor IP
- If the acquisition is successful, the IP will be written into the whitelist
- The whitelist editing pop-up window requires you to enter one IP per line, and fill in at least one IP

### 3. Remote assistance

The independent terminal page supports generating remote assistance connection information.

There are two modes:

- `Read-only mode`: The other party can only see the terminal interface and cannot input or operate.
- `Control mode`: The other party can see the terminal interface and can input and interact.

After generation you will get:- shared address
- Connection password

Support:- Copy the entire invitation message with one click### 4. Remote assistance page

Path:

-`/sharedterminal?id=...`

Visitors need to enter the connection password before joining the shared terminal.

Page support:

- Check connection status
- View the name and avatar of the sharer
- Switch terminal theme

### 5. Independent file management

Path:

-`/console/files?envid=...&path=...`

This is a complete file management page for a development environment.

Currently supported:

-Browse catalog
- Breadcrumb navigation
- Return to the upper level directory
-Refresh file list
-Create new file
-Create new directory
-Upload files
-Copy files
- Move files/directories
- Download files/directories
- Edit text files online
-Delete files

List display fields include:

- name
- size
-User
- Permission attributes
-Modification timeAdditional instructions:

- Online editing is not allowed for files over 1MB
- In the current independent file management page, the copy and delete menus are only open to files.
- Moving and downloading support files/directories

---

## 11. IDE auxiliary tools

Path:

-`/console/ide`

Currently this page is still a placeholder page, but two external links have been provided:

- Open source warehouse
-Official documentation

The page copy is `Stay tuned` and should not be described as a fully delivered feature page.

---

## 12. Developer Plaza

### 1. Square list

Path:

-`/playground`

Currently implemented:

-Search content
- Browse articles/task sharing cards
- View cover, title, abstract
- View author and views
- Post content after logging in
- If you are not logged in, clicking `Publish` will jump to the login page.

### 2. Publish contentPath:-`/playground/create`Currently there are only two available publishing types:

-`Write an article`
-`Share the tasks you have performed`

Description:

- The old state variables of type `project` are still retained in the code, but the current UI does not have an open project sharing entrance
- If opened with `/playground/create?taskid=...`, the page will automatically enter task sharing mode and pre-select the task

#### Article release

Support:

- title
- Markdown content
-Image upload

#### Task sharing

Support:- Select tasks from your own task list
- Fill in the title
- Fill in the Markdown content
-Upload picturesAdditional instructions:- The current front-end requires at least 1 image to be uploaded before it can be published.
- You can additionally select `output` files while the selected task is still running and the development environment is online
- These outputs will be packaged into ZIP by the front end and then uploaded together with the sharing
- Prompt `will be displayed on the square after review` after successful release

## 13. Public tasks

Path:

-`/tasks/public?id=...`

This page is currently not an independent display page, but a jump entrance:

- If it contains `id`, it will jump directly to `/console/task/:taskId`
- If there is no `id`, it will jump back to the homepage

Therefore it should not be described as a public task list page or a separate public details page.

---## 14. Enterprise management background

### 1. Path and navigation

Enterprise management background path:

-`/manager`

Enter by default:-`/manager/dashboard`The left menu currently contains:

- Dashboard
- Member management
- Development environment
- AI large model
-System image
-Administrator
- Operation records
-Other configurations

The upper right corner provides:

-`Refresh`

The administrator user menu in the lower left corner supports:

-Change password
- Log out

### 2. Dashboard

It is still a placeholder page, showing:

-`Stay tuned`

### 3. Member Management

The member management page consists of two cards:

-`Team Member`
-`Group`#### Team membersSupport:- Check the number and upper limit of members
-Add members in batches
- Enter multiple email addresses at once when adding
- When adding members, commas, newlines or semicolons are supported to separate mailboxes, and the mailbox format will be verified.
- Disable/enable members
- Send password reset emails to members
- View member joining time and recent usage time
- View the groups members belong to

#### Grouping

Support:

-Create new group
- Modify group name
- Delete group
- View the number of group members
- View the list of group members
-Adjust group members

### 4. Development environment

The team-level development environment page manages the host machine.

Support:-Bind to host
- View host status, specifications, architecture and IP
- Check the number of development environments on the host machine
- Modify host information
-Delete the host
- View the group to which the host belongs
- View the virtual machines in use on the host

When modifying the host, you can configure comments and groups that can use the host.

### 5. AI large model

Team model supports:

-Add
-Modify
-Health check
-Delete
- Check the group you belong to

When adding/modifying a team model, you can configure the interface format, model API address, API Token, model name, and groups that can use the model; a model health check will be performed before saving.

### 6. System image

Team image support:

-Add
-Modify
-Delete
- Check the group you belong to

When adding/modifying a team image, you can configure the image name, comments, and groups that can use the image.### 7. Administrator

Admin page supports:

- View all admins
-Add administrator
- Send password reset email to administrator

### 8. Operation record

The operation record page supports:

- View audit log form
- View time, user, operation, source IP
- View request content
- View response content
- Cursor paging
- Switch the number of items per page

### 9. Other configurations

Currently, team-level message notifications have been implemented in `Other configurations`.

The capabilities are basically the same as user-side notifications, supporting:

- DingTalk Robot
- Feishu Robot
- Enterprise WeChat robot
- Webhook
-Add
-Edit
-Test
-Delete
- Choose to subscribe to events

---